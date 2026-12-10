import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/** Etapa 4 de la reforma: gestor de tiradas, tiradas grupales y tiradas secretas. */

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
  const context = await browser.newContext();
  const page = await context.newPage();
  const user = newUser(prefix);
  await register(page, user);
  return { context, page, user };
}

async function roll(scope: Page | ReturnType<Page["getByRole"]>, formula: string, label?: string) {
  await scope.getByRole("textbox", { name: /^Fórmula/ }).fill(formula);
  if (label) await scope.getByRole("textbox", { name: /Situación/ }).fill(label);
  await scope.getByRole("button", { name: "Tirar", exact: true }).click();
}

test("RF4-01 sin sesión: se tira en la página, en una ventana flotante y en otra ventana, y el historial se comparte", async ({ page, context }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/herramientas/tiradas");
  await page.getByRole("textbox", { name: /^Fórmula/ }).fill("");
  await page.getByRole("button", { name: "Sumar un d20" }).click();
  await page.getByRole("textbox", { name: /^Fórmula/ }).pressSequentially("+5");
  await page.getByRole("button", { name: "Agregar modificador" }).click();
  await page.getByLabel("Valor del modificador 1").fill("-2");
  await page.getByLabel("Nombre del modificador 1").fill("cansado");
  await page.getByRole("textbox", { name: /Situación/ }).fill("Trepar");
  await page.getByRole("button", { name: "Tirar", exact: true }).click();

  const card = page.getByRole("article", { name: "Trepar" });
  await expect(card).toBeVisible();
  await expect(card.getByText("cansado")).toBeVisible();
  await expect(card.getByText("General")).toBeVisible();
  await expect(page.getByText("Sin sesión, el historial queda solo en esta pestaña.")).toBeVisible();

  // Ventana independiente: lo que tira llega a la principal.
  const [popup] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("group", { name: "Abrir Gestor de tiradas" }).getByRole("button", { name: "Otra ventana" }).click(),
  ]);
  await expect(popup).toHaveURL(/\/ventana\/tiradas$/);
  await roll(popup, "1d100", "Botín");
  await expect(popup.getByRole("article", { name: "Botín" })).toBeVisible();
  await expect(page.getByRole("article", { name: "Botín" })).toBeVisible();

  // Ventana flotante: ve el mismo historial y lo que tira aparece en la página y en la otra ventana.
  await page.getByRole("group", { name: "Abrir Gestor de tiradas" }).getByRole("button", { name: "Ventana flotante" }).click();
  const floating = page.getByRole("dialog", { name: "Gestor de tiradas" });
  await expect(floating.getByRole("article", { name: "Trepar" })).toBeVisible();
  await expect(floating.getByRole("article", { name: "Botín" })).toBeVisible();
  await roll(floating, "2d6", "Daño");
  await expect(page.getByRole("main").getByRole("article", { name: "Daño" })).toBeVisible();
  await expect(popup.getByRole("article", { name: "Daño" })).toBeVisible();
});

test("RF4-02 el director tira en secreto y en grupo; el jugador no recibe las secretas", async ({ browser }) => {
  const dm = await newSession(browser, "dm5");
  const campaign = await api(dm.page, "POST", "/api/campaigns", { name: "Mesa de dados" });
  expect(campaign.status).toBe(201);
  const id = campaign.json.id as number;
  const npcs: number[] = [];
  for (const [name, perception] of [["Centinela", "3"], ["Arquera", "8"]] as const) {
    const ch = await api(dm.page, "POST", "/api/characters", { name, maxHp: 10, baseInitiative: 1, isNpc: true });
    npcs.push(ch.json.id);
    expect((await api(dm.page, "POST", `/api/characters/${ch.json.id}/campaigns/${id}`)).status).toBe(204);
    expect((await api(dm.page, "POST", `/api/campaigns/${id}/characters/${ch.json.id}/attributes`,
      { name: "Percepción", value: perception, valueType: "NUMBER", dmOnly: false })).status).toBe(201);
  }
  // La Arquera se muestra a los jugadores; el Centinela queda oculto.
  expect((await api(dm.page, "PATCH", `/api/campaigns/${id}/characters/${npcs[1]}/visibility`, { visibleToPlayers: true })).status).toBe(204);

  const pj = await newSession(browser, "pj5");
  expect((await api(pj.page, "POST", "/api/campaigns/join", { code: campaign.json.joinCode })).status).toBe(200);

  // Desde la campaña, el jugador también ve las herramientas (solo tiradas).
  await pj.page.goto(`/campanas/${id}`);
  const pjTools = pj.page.getByRole("region", { name: "Herramientas de la campaña" });
  await expect(pjTools.getByText("Gestor de tiradas")).toBeVisible();
  await expect(pjTools.getByText("Gestor de iniciativa")).toHaveCount(0);

  await dm.page.goto(`/herramientas/tiradas?campana=${id}`);
  await expect(dm.page.getByText("Tiradas de Mesa de dados")).toBeVisible();
  await dm.page.getByRole("textbox", { name: /^Fórmula/ }).fill("1d20+7");
  await dm.page.getByRole("textbox", { name: /Situación/ }).fill("Emboscada del espectro");
  await dm.page.getByLabel(/Tirada secreta/).check();
  await dm.page.getByRole("button", { name: "Tirar en secreto" }).click();
  await expect(dm.page.getByRole("article", { name: "Emboscada del espectro" }).getByText("Secreta")).toBeVisible();
  await dm.page.getByLabel(/Tirada secreta/).uncheck();
  await roll(dm.page, "1d6", "Clima");
  await expect(dm.page.getByRole("article", { name: "Clima" })).toBeVisible();

  // Grupal: atributo + modificador para todos + uno propio + un nombre libre.
  await dm.page.getByRole("tab", { name: "Grupal" }).click();
  await dm.page.getByRole("textbox", { name: /Fórmula base/ }).fill("1d20+10");
  await dm.page.getByRole("textbox", { name: /Situación/ }).fill("Percepción del grupo");
  await dm.page.getByRole("textbox", { name: /Atributo de la ficha/ }).fill("Percepción");
  await dm.page.getByLabel("Centinela").check();
  await dm.page.getByLabel("Arquera").check();
  await dm.page.getByLabel("Nombre de otro objetivo").fill("Goblin 3");
  await dm.page.getByRole("button", { name: "Agregar", exact: true }).click();
  await dm.page.getByRole("button", { name: "Modificadores de Centinela" }).click();
  const selected = dm.page.getByRole("list", { name: "Objetivos elegidos" });
  await selected.getByRole("button", { name: "Agregar modificador" }).click();
  await selected.getByLabel("Valor del modificador 1").fill("-5");
  await selected.getByLabel("Nombre del modificador 1").fill("distraído");
  await dm.page.getByRole("button", { name: "Tirar para 3 objetivos" }).click();
  const group = dm.page.getByRole("article", { name: "Percepción del grupo" });
  await expect(group.getByText("Grupal · 3")).toBeVisible();
  await expect(group.getByText("Centinela")).toBeVisible();
  await expect(group.getByText("distraído")).toBeVisible();
  await expect(group.getByText(/No tiene ese atributo/)).toBeVisible(); // Goblin 3
  expect(await axe(dm.page)).toEqual([]);

  // El jugador: ve la pública y la grupal (con el PNJ oculto anónimo), nunca la secreta.
  await pj.page.goto(`/herramientas/tiradas?campana=${id}`);
  await expect(pj.page.getByRole("article", { name: "Clima" })).toBeVisible();
  const pjGroup = pj.page.getByRole("article", { name: "Percepción del grupo" });
  await expect(pjGroup.getByText("Personaje oculto")).toBeVisible();
  await expect(pjGroup.getByText("Arquera")).toBeVisible();
  await expect(pj.page.getByText("Centinela")).toHaveCount(0);
  await expect(pj.page.getByText(/Emboscada/)).toHaveCount(0);
  await expect(pj.page.getByLabel(/Tirada secreta/)).toHaveCount(0);
  await expect(pj.page.getByRole("tab", { name: "Grupal" })).toHaveCount(0);
  const raw = await api(pj.page, "GET", `/api/campaigns/${id}/rolls`);
  expect(raw.text).not.toContain("Emboscada");
  expect(raw.text).not.toContain("1d20+7");
  expect(raw.text).not.toContain("Centinela");
  expect((await api(pj.page, "GET", `/api/campaigns/${id}/rolls?filter=secret`)).status).toBe(403);
  expect((await api(pj.page, "POST", `/api/campaigns/${id}/rolls`, { formula: "1d20", visibility: "SECRET" })).status).toBe(403);
  expect(await axe(pj.page)).toEqual([]);

  // La tirada del jugador le llega al director con el refresco periódico.
  await roll(pj.page, "1d20+2", "Trepar el muro");
  await expect(dm.page.getByRole("article", { name: "Trepar el muro" })).toBeVisible({ timeout: 20_000 });

  await dm.context.close();
  await pj.context.close();
});

test("RF4-03 una fórmula inválida muestra el error del servidor y no se tira", async ({ page }) => {
  await page.goto("/herramientas/tiradas");
  await roll(page, "1d20x", "Nada");
  await expect(page.getByText(/No se entiende «x» en la posición 5/)).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
  await roll(page, "1d20 ; DROP TABLE users", "Nada");
  await expect(page.getByText(/No se entiende/)).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
});
