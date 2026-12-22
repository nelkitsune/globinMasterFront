import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/** Etapa 5 de la reforma: integración de punta a punta, rutas, cambio de usuario y compatibilidad. */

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
      return { status: res.status, text, json: text ? JSON.parse(text) : null };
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

async function campaignWith(dm: Page, name: string) {
  const res = await api(dm, "POST", "/api/campaigns", { name });
  expect(res.status).toBe(201);
  return { id: res.json.id as number, code: res.json.joinCode as string };
}

const diceGroup = (page: Page) =>
  page.getByRole("region", { name: "Herramientas de la campaña" }).getByRole("group", { name: /Abrir Gestor de tiradas/ });

test("RF5-01 una partida completa: personajes, notas, combate, tiradas en ventanas y archivo", async ({ browser }) => {
  const dm = await newSession(browser, "dm6");
  const name = `Cripta ${dm.user.username.slice(-5)}`;
  const { id, code } = await campaignWith(dm.page, name);

  const pj = await newSession(browser, "pj6");
  expect((await api(pj.page, "POST", "/api/campaigns/join", { code })).status).toBe(200);
  // El jugador no recibe el código de invitación.
  expect((await api(pj.page, "GET", `/api/campaigns/${id}`)).json.joinCode ?? null).toBeNull();
  const me = (await api(pj.page, "GET", "/auth/me")).json;
  const hero = await api(pj.page, "POST", "/api/characters", { name: "Brisa", maxHp: 14, baseInitiative: 3, userId: me.id });
  expect((await api(pj.page, "POST", `/api/characters/${hero.json.id}/campaigns/${id}`)).status).toBe(204);
  expect((await api(pj.page, "POST", `/api/campaigns/${id}/characters/${hero.json.id}/notes`,
    { title: "Mi diario", content: "Desconfío del guardián", visibility: "PERSONAL" })).status).toBe(201);

  const npc = await api(dm.page, "POST", "/api/characters", { name: "Guardián de hueso", maxHp: 30, baseInitiative: 2, isNpc: true });
  expect((await api(dm.page, "POST", `/api/characters/${npc.json.id}/campaigns/${id}`)).status).toBe(204);
  expect((await api(dm.page, "POST", `/api/campaigns/${id}/characters/${npc.json.id}/attributes`,
    { name: "Debilidad", value: "fuego", valueType: "TEXT", dmOnly: true })).status).toBe(201);
  expect((await api(dm.page, "POST", `/api/campaigns/${id}/characters/${hero.json.id}/notes`,
    { title: "Plan del director", content: "El guardián la traiciona", visibility: "DM_PRIVATE" })).status).toBe(201);

  // Combate de la campaña en una ventana independiente.
  await dm.page.goto(`/campanas/${id}`);
  const [popup] = await Promise.all([
    dm.context.waitForEvent("page"),
    dm.page.getByRole("region", { name: "Herramientas de la campaña" }).getByRole("group", { name: /Abrir Gestor de iniciativa/ })
      .getByRole("button", { name: "Otra ventana" }).click(),
  ]);
  await expect(popup).toHaveURL(new RegExp(`/ventana/iniciativa\\?campana=${id}$`));
  await popup.getByRole("button", { name: "Agregar al combate" }).first().click();
  const add = popup.getByRole("dialog", { name: "Agregar al combate" });
  await add.getByLabel("Nombre").fill("Guardián");
  await add.getByLabel("Puntos de golpe").fill("30");
  await add.locator("#form-combatiente").evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(popup.getByRole("status").filter({ hasText: "Guardado" })).toBeVisible();

  // Tirada desde la ventana flotante de tiradas: queda marcada con la ronda del combate.
  await diceGroup(dm.page).getByRole("button", { name: "Ventana flotante" }).click();
  const floating = dm.page.getByRole("dialog", { name: /Gestor de tiradas/ });
  await floating.getByRole("textbox", { name: /^Fórmula/ }).fill("1d20+4");
  await floating.getByRole("textbox", { name: /Situación/ }).fill("Ataque del guardián");
  await floating.getByLabel(/Tirada secreta/).check();
  await floating.getByLabel(/Durante el combate/).check();
  await floating.getByRole("button", { name: "Tirar en secreto" }).click();
  await expect(floating.getByRole("article", { name: "Ataque del guardián" }).getByText(/Combate · ronda \d+/)).toBeVisible();
  await floating.getByLabel(/Tirada secreta/).uncheck();
  await floating.getByRole("textbox", { name: /^Fórmula/ }).fill("1d6");
  await floating.getByRole("textbox", { name: /Situación/ }).fill("Derrumbe");
  await floating.getByRole("button", { name: "Tirar", exact: true }).click();
  await expect(floating.getByRole("article", { name: "Derrumbe" })).toBeVisible();
  expect(await axe(dm.page)).toEqual([]);

  // El jugador: ve la pública, no la secreta, ni la nota privada, ni el PNJ oculto.
  await pj.page.goto(`/campanas/${id}/personajes/${hero.json.id}`);
  await pj.page.getByRole("tab", { name: /Notas/ }).click();
  await expect(pj.page.getByText("Mi diario")).toBeVisible();
  await expect(pj.page.getByText("Plan del director")).toHaveCount(0);
  await pj.page.goto(`/campanas/${id}`);
  await expect(pj.page.getByText("Guardián de hueso")).toHaveCount(0);
  await pj.page.goto(`/herramientas/tiradas?campana=${id}`);
  await expect(pj.page.getByRole("article", { name: "Derrumbe" })).toBeVisible();
  await expect(pj.page.getByText("Ataque del guardián")).toHaveCount(0);
  const sheet = await api(pj.page, "GET", `/api/campaigns/${id}/characters/${npc.json.id}`);
  expect(sheet.status).toBe(404);
  expect(await axe(pj.page)).toEqual([]);

  // Al archivar, todo queda de solo lectura.
  expect((await api(dm.page, "PATCH", `/api/campaigns/${id}`, { active: false })).status).toBe(200);
  await dm.page.goto(`/herramientas/tiradas?campana=${id}`);
  // La ventana flotante de tiradas sigue abierta y puede mostrar el mismo aviso: se mira la página.
  await expect(dm.page.locator("#contenido").getByText("La campaña está archivada: podés ver el historial, pero no tirar.")).toBeVisible();
  await popup.reload();
  await expect(popup.getByText("La campaña está archivada: el combate se puede ver, pero no cambiar.")).toBeVisible();
  expect((await api(pj.page, "POST", `/api/campaigns/${id}/rolls`, { formula: "1d20" })).status).toBe(409);

  await dm.context.close();
  await pj.context.close();
});

test("RF5-02 rutas independientes y parámetros de URL no dan acceso a otra campaña", async ({ browser, page }) => {
  const dm = await newSession(browser, "dm7");
  const name = `Bóveda ${dm.user.username.slice(-5)}`;
  const { id } = await campaignWith(dm.page, name);
  const npc = await api(dm.page, "POST", "/api/characters", { name: "Custodio sellado", maxHp: 9, baseInitiative: 0, isNpc: true });
  await api(dm.page, "POST", `/api/characters/${npc.json.id}/campaigns/${id}`);

  // Sin sesión, las ventanas de campaña piden login y conservan el destino.
  for (const tool of ["iniciativa", "tiradas"]) {
    await page.goto(`/ventana/${tool}?campana=${id}`);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(`/ventana/${tool}?campana=${id}`).replace(/[?]/g, "\\?")}`));
  }

  // Un usuario ajeno con la URL: ni el nombre de la campaña ni el del PNJ.
  const outsider = await newSession(browser, "aj7");
  for (const url of [`/herramientas/tiradas?campana=${id}`, `/ventana/iniciativa?campana=${id}`, `/campanas/${id}`, `/campanas/${id}/personajes/${npc.json.id}`]) {
    await outsider.page.goto(url);
    await expect(outsider.page.locator("main")).not.toContainText(name);
    await expect(outsider.page.locator("main")).not.toContainText("Custodio sellado");
  }
  await outsider.page.goto(`/campanas/${id}`);
  await expect(outsider.page.getByText("No encontramos esta campaña")).toBeVisible();
  expect(await axe(outsider.page)).toEqual([]);

  await dm.context.close();
  await outsider.context.close();
});

test("RF5-03 si la sesión vence y entra otra persona, no ve las ventanas ni las tiradas del anterior", async ({ browser }) => {
  const a = await newSession(browser, "a8");
  const name = `Secreta ${a.user.username.slice(-5)}`;
  const { id } = await campaignWith(a.page, name);
  await a.page.goto(`/campanas/${id}`);
  await diceGroup(a.page).getByRole("button", { name: "Ventana flotante" }).click();
  await expect(a.page.getByRole("dialog", { name: /Gestor de tiradas/ })).toContainText(name);
  expect(await a.page.evaluate(() => localStorage.getItem("gm:ventanas"))).toContain(`"campaignId":${id}`);

  // La sesión vence sin cerrarse (se pierden las cookies) y otra persona usa el mismo navegador.
  await a.context.clearCookies();
  const b = newUser("b8");
  await register(a.page, b);
  await a.page.goto("/herramientas/tiradas");
  await expect(a.page.getByRole("dialog", { name: /Gestor de tiradas/ })).toHaveCount(0);
  await expect(a.page.getByText(name)).toHaveCount(0);
  expect(await a.page.evaluate(() => localStorage.getItem("gm:ventanas") ?? "")).not.toContain(`"campaignId":${id}`);
  await a.context.close();
});

test("RF5-04 código nuevo, quitar jugadores, dejar la campaña y reactivarla", async ({ browser }) => {
  const dm = await newSession(browser, "dm9");
  const name = `Torre ${dm.user.username.slice(-5)}`;
  const { id, code: oldCode } = await campaignWith(dm.page, name);

  await dm.page.goto(`/campanas/${id}`);
  await dm.page.getByRole("button", { name: "Código nuevo" }).click();
  await dm.page.getByRole("dialog").getByRole("button", { name: "Código nuevo" }).click();
  await expect(dm.page.getByText("Listo, la campaña tiene un código nuevo.")).toBeVisible();
  const code = (await api(dm.page, "GET", `/api/campaigns/${id}`)).json.joinCode as string;
  expect(code).not.toBe(oldCode);

  const p1 = await newSession(browser, "pa9");
  expect((await api(p1.page, "POST", "/api/campaigns/join", { code: oldCode })).status).toBe(404);
  expect((await api(p1.page, "POST", "/api/campaigns/join", { code })).status).toBe(200);
  const p2 = await newSession(browser, "pb9");
  expect((await api(p2.page, "POST", "/api/campaigns/join", { code })).status).toBe(200);

  // El director quita a p2: pierde el acceso y su ventana de tiradas avisa.
  await p2.page.goto(`/herramientas/tiradas?campana=${id}`);
  await expect(p2.page.getByText(`Tiradas de ${name}`)).toBeVisible();
  await dm.page.reload();
  await dm.page.getByRole("tab", { name: /Jugadores/ }).click();
  await dm.page.getByRole("button", { name: `Quitar a ${p2.user.username} de la campaña` }).click();
  await dm.page.getByRole("dialog").getByRole("button", { name: "Quitar jugador" }).click();
  await expect(dm.page.getByRole("button", { name: `Quitar a ${p2.user.username} de la campaña` })).toHaveCount(0);
  expect((await api(p2.page, "GET", `/api/campaigns/${id}`)).status).toBe(403);
  await p2.page.reload();
  await expect(p2.page.getByText(`Tiradas de ${name}`)).toHaveCount(0);

  // p1 abre una ventana flotante de la campaña y después la deja: la ventana se cierra.
  await p1.page.goto(`/campanas/${id}`);
  await diceGroup(p1.page).getByRole("button", { name: "Ventana flotante" }).click();
  await expect(p1.page.getByRole("dialog", { name: /Gestor de tiradas/ })).toBeVisible();
  // Minimizada, para que no tape el botón: sigue abierta en la barra de ventanas.
  await p1.page.getByRole("button", { name: /^Minimizar/ }).click();
  await p1.page.getByRole("button", { name: "Dejar la campaña" }).click();
  await p1.page.getByRole("dialog", { name: /Dejar la campaña/ }).getByRole("button", { name: "Dejar la campaña" }).click();
  await expect(p1.page).toHaveURL(/\/campanas$/);
  await expect(p1.page.getByRole("dialog", { name: /Gestor de tiradas/ })).toHaveCount(0);
  expect(await p1.page.evaluate(() => localStorage.getItem("gm:ventanas") ?? "")).not.toContain(`"campaignId":${id}`);

  // Archivar y reactivar desde la interfaz.
  await dm.page.getByRole("button", { name: "Archivar" }).click();
  await dm.page.getByRole("dialog").getByRole("button", { name: "Archivar" }).click();
  await expect(dm.page.getByText("Campaña archivada.")).toBeVisible();
  await dm.page.getByRole("button", { name: "Reactivar" }).click();
  await dm.page.getByRole("dialog").getByRole("button", { name: "Reactivar" }).click();
  await expect(dm.page.getByText("Campaña reactivada.")).toBeVisible();
  expect((await api(dm.page, "GET", `/api/campaigns/${id}`)).json.active).toBe(true);
  expect(await axe(dm.page)).toEqual([]);

  await dm.context.close();
  await p1.context.close();
  await p2.context.close();
});

test("RF5-05 el Codex de PF1 conserva su contenido: listas y fichas", async ({ page }) => {
  for (const [list, detail] of [
    ["/biblioteca/pf1/dotes", /\/biblioteca\/pf1\/dotes\/\d+$/],
    ["/biblioteca/pf1/reglas", /\/biblioteca\/pf1\/reglas\/\d+$/],
    ["/biblioteca/pf1/conjuros", /\/biblioteca\/pf1\/conjuros\/\d+$/],
  ] as const) {
    await page.goto(list);
    // La lista de conjuros muestra resultados después de buscar.
    // Una ficha: ni la lista de una clase ni la introducción del capítulo (el aviso de arriba de las dotes).
    const first = page.locator(`main a[href^="${list}/"]:not([href*="/clase/"]):not([href$="/introduccion"])`).first();
    await expect(first).toBeVisible();
    // Con la página ya hidratada: un clic antes puede perderse.
    await page.waitForLoadState("networkidle");
    await first.click();
    await expect(page).toHaveURL(detail);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/No encontramos/)).toHaveCount(0);
  }
  const classes = await page.request.get("/api/magic/spell-classes");
  expect(classes.ok()).toBeTruthy();
  const cls = (await classes.json())[0];
  // La ruta vieja de una clase lleva a la lista filtrada por su código.
  await page.goto(`/biblioteca/pf1/conjuros/clase/${cls.id}`);
  await expect(page).toHaveURL(new RegExp(`/biblioteca/pf1/conjuros\\?clase=${cls.code}$`));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/No encontramos/)).toHaveCount(0);
  await expect(page.locator(`main a[href^="/biblioteca/pf1/conjuros/"]`).first()).toBeVisible();
});
