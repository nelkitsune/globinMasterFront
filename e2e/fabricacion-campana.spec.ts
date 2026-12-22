import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/**
 * Fabricación en campaña (Etapa 6): la jugadora arma una fabricación con el asistente y el perfil de su personaje,
 * el director la aprueba, la jugadora la empieza (cobra del monedero) y la termina; el objeto queda en el inventario.
 */

const axe = async (page: Page) => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

async function api(page: Page, method: string, url: string, body?: unknown, key?: string) {
  return page.evaluate(
    async ({ method, url, body, key }) => {
      const xsrf = decodeURIComponent(document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="))?.split("=")[1] ?? "");
      const headers: Record<string, string> = { "Content-Type": "application/json", "X-XSRF-TOKEN": xsrf };
      if (key) headers["Idempotency-Key"] = key;
      const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      const text = await res.text();
      return { status: res.status, json: text ? JSON.parse(text) : null };
    },
    { method, url, body, key }
  );
}

async function newSession(browser: Browser, prefix: string) {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  const user = newUser(prefix);
  await register(page, user);
  return { context, page, user };
}

/** Director con una campaña y una jugadora con su PJ "Brena", con 20 po y perfil de fabricante (+10 en armas). */
async function table(browser: Browser) {
  const dm = await newSession(browser, "dmF");
  const campaign = await api(dm.page, "POST", "/api/campaigns", { name: `Forja ${dm.user.username.slice(-5)}` });
  expect(campaign.status).toBe(201);
  const id = campaign.json.id as number;
  const pj = await newSession(browser, "pjF");
  expect((await api(pj.page, "POST", "/api/campaigns/join", { code: campaign.json.joinCode })).status).toBe(200);
  const me = (await api(pj.page, "GET", "/auth/me")).json;
  const hero = await api(pj.page, "POST", "/api/characters", { name: "Brena", maxHp: 12, baseInitiative: 2, userId: me.id });
  expect((await api(pj.page, "POST", `/api/characters/${hero.json.id}/campaigns/${id}`)).status).toBe(204);
  const summary = await api(dm.page, "GET", `/api/campaigns/${id}/treasury`);
  const wallet = summary.json.characterWallets.find((w: { characterId: number }) => w.characterId === hero.json.id).id;
  expect((await api(dm.page, "POST", `/api/campaigns/${id}/treasury/movements`,
    { type: "DEPOSIT", targetWalletId: wallet, coins: { po: "20" } }, crypto.randomUUID())).status).toBe(201);
  const profile = await api(pj.page, "PUT", `/api/campaigns/${id}/crafting/profiles/${hero.json.id}`,
    { data: { skillBonuses: { "craft.weapons": 10 } }, version: 0 });
  expect(profile.status).toBe(200);
  return { dm, pj, id };
}

const crafting = async (page: Page, id: number) => {
  await page.goto(`/campanas/${id}?tab=fabricacion`);
  await expect(page.getByRole("tab", { name: /En curso/ })).toBeVisible({ timeout: 15_000 });
};

test("FE-15 la jugadora arma la fabricación con el asistente y el perfil", async ({ browser }) => {
  const { pj, id } = await table(browser);
  await crafting(pj.page, id);
  const page = pj.page;
  await page.getByRole("tab", { name: "Nueva fabricación" }).click();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByRole("searchbox").last().fill("espada larga");
  await page.getByRole("radio", { name: /^Espada larga/ }).first().click();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByLabel(/Bonificador de Artesanía/).fill("2");
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await page.getByRole("button", { name: "Usar en la campaña" }).click();
  // Con el perfil vale +10, no el +2 del asistente.
  await expect(page.getByText("Bonificador:").locator("..")).toContainText("10");
  await expect(page.getByText("Perfil sin verificar")).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(page.getByRole("heading", { level: 3, name: /Espada larga/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Enviar para aprobar" }).click();
  await expect(page.getByText("Esperando aprobación").first()).toBeVisible();
});

test("FE-16 el director aprueba, la jugadora empieza (cobra) y termina; queda en el inventario", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);
  const created = await api(pj.page, "POST", `/api/campaigns/${id}/crafting/projects`, {
    characterId: (await api(pj.page, "GET", `/api/campaigns/${id}/crafting/profiles`)).json[0].characterId,
    kind: "MUNDANE", name: "Hoja de prueba", mundane: { dcRow: "martialWeapon", unitPriceCp: 1500, quantity: 1 },
  });
  expect(created.status).toBe(201);
  expect((await api(pj.page, "POST", `/api/campaigns/${id}/crafting/projects/${created.json.project.id}/submit`,
    { version: created.json.project.version })).status).toBe(200);

  await crafting(dm.page, id);
  await expect(dm.page.getByText(/1 fabricación esperando tu aprobación/)).toBeVisible();
  await dm.page.getByRole("button", { name: /Hoja de prueba/ }).click();
  await dm.page.getByRole("button", { name: "Aprobar" }).click();
  await expect(dm.page.getByText("Aprobada").first()).toBeVisible();
  expect(await axe(dm.page)).toEqual([]);

  await crafting(pj.page, id);
  await pj.page.getByRole("button", { name: /Hoja de prueba/ }).click();
  await pj.page.getByRole("button", { name: /^Empezar \(cobra 5 po\)/ }).click();
  await expect(pj.page.getByText("Pagado: 5 po")).toBeVisible();
  await pj.page.getByRole("button", { name: "Elegir 10" }).click();
  await expect(pj.page.getByText("Terminada").first()).toBeVisible();
  await pj.page.getByRole("tab", { name: "Inventario" }).click();
  await expect(pj.page.getByRole("rowheader", { name: "Hoja de prueba" })).toBeVisible();
  // En la tesorería quedan 15 po.
  const summary = await api(dm.page, "GET", `/api/campaigns/${id}/treasury`);
  expect(Number(summary.json.characterWallets[0].balance.po)).toBe(15);
});
