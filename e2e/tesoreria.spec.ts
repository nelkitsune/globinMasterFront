import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/**
 * Tesorería de campaña (Etapas A–E): monedas físicas, operaciones con vista previa del servidor,
 * aportes a un fondo, robos ocultos del director y tiempo real entre dos sesiones.
 */

const axe = async (page: Page) => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

/** Pedido a la API con la sesión del navegador (cookie + CSRF), para preparar datos. */
async function api(page: Page, method: string, url: string, body?: unknown) {
  return page.evaluate(
    async ({ method, url, body }) => {
      const xsrf = decodeURIComponent(document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="))?.split("=")[1] ?? "");
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": xsrf },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      return { status: res.status, json: text ? JSON.parse(text) : null };
    },
    { method, url, body }
  );
}

async function newSession(browser: Browser, prefix: string) {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  const user = newUser(prefix);
  await register(page, user);
  return { context, page, user };
}

/** Director con una campaña, una jugadora con su PJ "Brena" y un PNJ oculto "Prestamista". */
async function table(browser: Browser) {
  const dm = await newSession(browser, "dmT");
  const campaign = await api(dm.page, "POST", "/api/campaigns", { name: `Tesoro ${dm.user.username.slice(-5)}` });
  expect(campaign.status).toBe(201);
  const id = campaign.json.id as number;

  const pj = await newSession(browser, "pjT");
  expect((await api(pj.page, "POST", "/api/campaigns/join", { code: campaign.json.joinCode })).status).toBe(200);
  const me = (await api(pj.page, "GET", "/auth/me")).json;
  const hero = await api(pj.page, "POST", "/api/characters", { name: "Brena", maxHp: 12, baseInitiative: 2, userId: me.id });
  expect((await api(pj.page, "POST", `/api/characters/${hero.json.id}/campaigns/${id}`)).status).toBe(204);
  const npc = await api(dm.page, "POST", "/api/characters", { name: "Prestamista", maxHp: 8, baseInitiative: 1, isNpc: true });
  expect((await api(dm.page, "POST", `/api/characters/${npc.json.id}/campaigns/${id}`)).status).toBe(204);
  return { dm, pj, id };
}

const treasury = async (page: Page, id: number) => {
  await page.goto(`/campanas/${id}?tab=tesoreria`);
  await expect(page.getByRole("status").filter({ hasText: "En vivo" }).first()).toBeVisible({ timeout: 15_000 });
};

/** La tarjeta de un monedero (el título es un h3 con su nombre). */
const card = (page: Page, name: string): Locator =>
  page.getByRole("heading", { level: 3, name, exact: true }).locator("xpath=ancestor::div[contains(@class,'p-4')][1]");

/** Una cantidad de una moneda, sin confundir 7 con 17. */
const coin = (n: number, c: string) => new RegExp(String.raw`(^|\D)${n}\s*${c}`);

/** Completa montos en el diálogo abierto y confirma cuando la vista previa del servidor está al día. */
async function confirm(dialog: Locator, button = "Confirmar") {
  const ok = dialog.getByRole("button", { name: button });
  await expect(ok).toBeEnabled({ timeout: 10_000 });
  await ok.click();
}

test("TE-01 ingreso con decimales: las monedas quedan físicas y la jugadora lo ve en vivo", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);
  await treasury(dm.page, id);
  await treasury(pj.page, id);

  await dm.page.getByRole("button", { name: "Registrar un ingreso en Brena" }).click();
  const dialog = dm.page.getByRole("dialog", { name: "Operación en Brena" });
  await dialog.getByLabel(/^PO/).fill("175,5");
  await dialog.getByLabel("Detalle").fill("Botín de la cripta");
  // La vista previa del servidor: 175,5 PO son 175 PO y 5 PP (nunca se normaliza hacia arriba).
  await expect(dialog.getByText("Saldo resultante:")).toBeVisible();
  await confirm(dialog);
  await expect(dm.page.getByText("Operación registrada")).toBeVisible();

  // La jugadora no recargó: el stream le avisa.
  const mine = card(pj.page, "Brena");
  await expect(mine).toContainText(coin(175, "PO"), { timeout: 10_000 });
  await expect(mine).toContainText(coin(5, "PP"));
  await expect(pj.page.getByText("Botín de la cripta")).toBeVisible();
  await expect(pj.page.getByText("Equivale a 175,5 PO").first()).toBeVisible();

  await dm.context.close();
  await pj.context.close();
});

test("TE-02 la jugadora aporta al fondo del grupo y el director lo ve en vivo", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);
  const summary = (await api(dm.page, "GET", `/api/campaigns/${id}/treasury`)).json;
  const brena = summary.characterWallets.find((w: { characterName: string }) => w.characterName === "Brena").id;
  const dep = await dm.page.evaluate(async ({ id, brena }) => {
    const xsrf = decodeURIComponent(document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="))?.split("=")[1] ?? "");
    const res = await fetch(`/api/campaigns/${id}/treasury/movements`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": xsrf, "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({ type: "DEPOSIT", targetWalletId: brena, coins: { po: "10" } }),
    });
    return res.status;
  }, { id, brena });
  expect(dep).toBe(201);
  expect((await api(dm.page, "POST", `/api/campaigns/${id}/treasury/wallets`,
    { name: "Fondo del grupo", visibility: "PARTY", playersCanDeposit: true })).status).toBe(201);

  await treasury(dm.page, id);
  await treasury(pj.page, id);
  await pj.page.getByRole("button", { name: "Aportar al fondo" }).click();
  const dialog = pj.page.getByRole("dialog");
  await dialog.getByLabel(/^PC/).fill("7");
  // Paga con vuelto: rompe una moneda de plata.
  await expect(dialog.getByText("Saldo resultante:").first()).toBeVisible();
  await confirm(dialog);
  await expect(pj.page.getByText("Operación registrada")).toBeVisible();

  const fund = dm.page.getByRole("heading", { name: "Fondos compartidos" }).locator("xpath=ancestor::section[1]");
  await expect(fund).toContainText(coin(7, "PC"), { timeout: 10_000 });
  await expect(dm.page.getByRole("listitem").filter({ hasText: "Transferencia" }).first()).toContainText("Fondo del grupo");

  await dm.context.close();
  await pj.context.close();
});

test("TE-03 robo oculto: la jugadora ve bajar el saldo sin el movimiento hasta que se revela", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);
  await treasury(dm.page, id);
  await dm.page.getByRole("button", { name: "Registrar un ingreso en Brena" }).click();
  let dialog = dm.page.getByRole("dialog", { name: "Operación en Brena" });
  await dialog.getByLabel(/^PO/).fill("10");
  await confirm(dialog);
  await expect(dm.page.getByText("Operación registrada")).toBeVisible();

  await treasury(pj.page, id);
  await expect(card(pj.page, "Brena")).toContainText(coin(10, "PO"));

  // El director roba con tirada de Percepción que la jugadora no supera.
  await dm.page.getByRole("button", { name: "Más operaciones con Brena" }).click();
  await dm.page.getByRole("dialog").getByLabel("Operación").selectOption("THEFT");
  dialog = dm.page.getByRole("dialog", { name: "Robo a Brena" });
  await expect(dialog.getByLabel("A dónde va")).toHaveValue(/\d+/); // el PNJ, primero
  await dialog.getByLabel(/^PO/).fill("3");
  await dialog.getByLabel("Detalle").fill("El carterista del puerto");
  await dialog.getByRole("checkbox", { name: /Tirar Percepción/ }).check();
  await dialog.getByLabel("CD del ladrón").fill("18");
  await dialog.getByLabel("Resultado del jugador").fill("12");
  await expect(dialog.getByText("No se da cuenta (12 < 18).")).toBeVisible();
  expect(await axe(dm.page)).toEqual([]);
  await confirm(dialog, "Robar (oculto)");
  await expect(dm.page.getByText("Robo registrado, oculto para el jugador")).toBeVisible();

  const theft = dm.page.getByRole("listitem").filter({ hasText: "El carterista del puerto" });
  await expect(theft).toContainText("Oculto al jugador");
  await expect(theft).toContainText("CD 18 · Percepción 12 · no se dio cuenta");

  // La jugadora: el saldo baja en vivo, el movimiento no aparece y el PNJ oculto no se nombra.
  await expect(card(pj.page, "Brena")).toContainText(coin(7, "PO"), { timeout: 10_000 });
  await expect(pj.page.getByText("El carterista del puerto")).toHaveCount(0);
  await expect(pj.page.getByRole("listitem").filter({ hasText: "Robo" })).toHaveCount(0);
  await expect(pj.page.locator("main")).not.toContainText("Prestamista");

  // El director lo revela: a la jugadora le aparece solo, sin la tirada.
  await theft.getByRole("button", { name: "Revelar" }).click();
  await dm.page.getByRole("dialog", { name: "¿Revelar el robo?" }).getByRole("button", { name: "Revelar" }).click();
  await expect(dm.page.getByText("Robo revelado")).toBeVisible();
  const seen = pj.page.getByRole("listitem").filter({ hasText: "El carterista del puerto" });
  await expect(seen).toBeVisible({ timeout: 10_000 });
  await expect(seen).toContainText("Alguien desconocido");
  await expect(seen).not.toContainText("Percepción");
  await expect(pj.page.getByRole("button", { name: "Revelar" })).toHaveCount(0);

  await dm.context.close();
  await pj.context.close();
});

test("TE-04 si la jugadora se percata, el director frustra (no queda nada) o concreta (lo ve)", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);
  await treasury(dm.page, id);
  await dm.page.getByRole("button", { name: "Registrar un ingreso en Brena" }).click();
  const deposit = dm.page.getByRole("dialog", { name: "Operación en Brena" });
  await deposit.getByLabel(/^PO/).fill("5");
  await confirm(deposit);
  await expect(dm.page.getByText("Operación registrada")).toBeVisible();
  const count = async () => (await api(dm.page, "GET", `/api/campaigns/${id}/treasury/movements`)).json.length as number;
  const before = await count();

  const openTheft = async () => {
    await dm.page.getByRole("button", { name: "Más operaciones con Brena" }).click();
    await dm.page.getByRole("dialog").getByLabel("Operación").selectOption("THEFT");
    const d = dm.page.getByRole("dialog", { name: "Robo a Brena" });
    await d.getByLabel(/^PO/).fill("1");
    await d.getByLabel("Detalle").fill("Manotazo en la feria");
    await d.getByRole("checkbox", { name: /Tirar Percepción/ }).check();
    await d.getByLabel("CD del ladrón").fill("15");
    await d.getByLabel("Resultado del jugador").fill("17");
    await expect(d.getByText("Se da cuenta (17 ≥ 15).")).toBeVisible();
    return d;
  };

  await (await openTheft()).getByRole("button", { name: "Frustrar robo" }).click();
  await expect(dm.page.getByText("Robo frustrado: no se registró nada.")).toBeVisible();
  expect(await count()).toBe(before);

  await treasury(pj.page, id);
  await confirm(await openTheft(), "Concretar robo (lo va a ver)");
  await expect(dm.page.getByText("Robo registrado: el jugador lo ve")).toBeVisible();
  const seen = pj.page.getByRole("listitem").filter({ hasText: "Manotazo en la feria" });
  await expect(seen).toBeVisible({ timeout: 10_000 });
  await expect(seen).toContainText("Robo");
  await expect(card(pj.page, "Brena")).toContainText(coin(4, "PO"));

  await dm.context.close();
  await pj.context.close();
});

test("TE-05 la tesorería en un teléfono, sin violaciones de accesibilidad @mobile", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);
  await pj.page.setViewportSize({ width: 390, height: 844 });
  await treasury(pj.page, id);
  expect(await axe(pj.page)).toEqual([]);
  await pj.page.getByRole("button", { name: "Registrar un ingreso en Brena" }).click();
  const dialog = pj.page.getByRole("dialog", { name: "Operación en Brena" });
  await dialog.getByLabel(/^PO/).fill("2");
  await expect(dialog.getByText("Saldo resultante:")).toBeVisible();
  expect(await axe(pj.page)).toEqual([]);
  // Los jugadores no tienen ajustes ni robos.
  await expect(dialog.getByLabel("Operación").locator("option", { hasText: "Robar" })).toHaveCount(0);
  await expect(dialog.getByLabel("Operación").locator("option", { hasText: "Ajuste" })).toHaveCount(0);

  await dm.context.close();
  await pj.context.close();
});
