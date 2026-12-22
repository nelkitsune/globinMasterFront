import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/**
 * FE-20..21: fabricador personalizado (D-44). El director arma un conjunto de reglas propio (cambia la materia prima
 * a la mitad y quita una regla), calcula con él y se lo manda a una jugadora, que lo usa en la campaña sin poder
 * cambiarlo. Las reglas oficiales no cambian.
 */

const axe = async (page: Page) => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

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

/** Espada larga con +10 hasta el resultado, dentro de `scope` (la pestaña del conjunto o la campaña). */
async function sword(page: Page, scope = page.locator("body")) {
  const next = () => scope.getByRole("button", { name: "Siguiente", exact: true }).click();
  await next();
  await scope.getByRole("searchbox").last().fill("Espada larga");
  await scope.getByRole("radio", { name: /^Espada larga/ }).first().click();
  await next();
  await next();
  await scope.getByLabel(/Bonificador de Artesanía \(armas\)/).fill("10");
  await next();
  await scope.getByRole("button", { name: "Calcular", exact: true }).click();
}

test("FE-20 el director cambia y quita reglas en un conjunto propio; la herramienta oficial no cambia", async ({ browser }) => {
  const { page } = await newSession(browser, "dmR");
  await page.goto("/herramientas/fabricacion");
  await page.getByRole("tab", { name: "Personalizado" }).click();
  await page.getByLabel("Nombre del conjunto nuevo").fill("Forja veloz");
  await page.getByRole("button", { name: "Crear" }).click();

  const rules = page.locator("#panel-rs-rules");
  await page.locator("#tab-rs-rules").click();
  await page.getByLabel("Buscar regla").fill("R-MUN-11");
  await rules.getByRole("button", { name: "Cambiar valores" }).click();
  await rules.getByLabel("Denominador").fill("2");
  await expect(rules.getByText("Oficial: 3")).toBeVisible();
  await rules.getByRole("button", { name: "Guardar cambio" }).click();
  await expect(rules.getByText("Cambiada", { exact: true })).toBeVisible();

  await page.getByLabel("Buscar regla").fill("R-MAG-14");
  await rules.getByRole("button", { name: "Quitar" }).click();
  // La regla quitada queda marcada siempre, arriba de las pestañas.
  const banner = page.getByRole("status").filter({ hasText: "Este conjunto quita 1 regla" });
  await expect(banner).toContainText("(R-MAG-14)");
  expect(await axe(page)).toEqual([]);

  await page.locator("#tab-rs-calc").click();
  await expect(banner).toBeVisible();
  const calc = page.locator("#panel-rs-calc");
  await sword(page, calc);
  await expect(calc.getByText("Materia prima del objeto: 15 po × 1/2 = 7,5 po.")).toBeVisible();
  await expect(calc.getByText("Incluye reglas no oficiales")).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // Volver a la oficial: la regla vuelve a 1/3 en el conjunto, y la herramienta oficial nunca cambió.
  await page.locator("#tab-rs-rules").click();
  await page.getByLabel("Buscar regla").fill("R-MUN-11");
  await rules.getByRole("button", { name: "Volver a la oficial" }).click();
  await expect(rules.getByText("Oficial", { exact: true })).toBeVisible();

  await page.goto("/herramientas/fabricacion");
  await sword(page);
  await expect(page.getByText("Materia prima del objeto: 15 po × 1/3 = 5 po.")).toBeVisible();
});

test("FE-21 la jugadora usa en la campaña el conjunto que le mandó el director, sin poder cambiarlo", async ({ browser }) => {
  const dm = await newSession(browser, "dmR");
  const campaign = await api(dm.page, "POST", "/api/campaigns", { name: `Mesa ${dm.user.username.slice(-5)}` });
  expect(campaign.status).toBe(201);
  const id = campaign.json.id as number;
  const pj = await newSession(browser, "pjR");
  expect((await api(pj.page, "POST", "/api/campaigns/join", { code: campaign.json.joinCode })).status).toBe(200);
  const me = (await api(pj.page, "GET", "/auth/me")).json;
  const hero = await api(pj.page, "POST", "/api/characters", { name: "Brena", maxHp: 12, baseInitiative: 2, userId: me.id });
  expect((await api(pj.page, "POST", `/api/characters/${hero.json.id}/campaigns/${id}`)).status).toBe(204);

  const set = await api(dm.page, "POST", "/api/crafting/rulesets", { name: "Reglas de la mesa" });
  expect(set.status).toBe(201);
  const changed = await api(dm.page, "PUT", `/api/crafting/rulesets/${set.json.id}/rules/R-MUN-11`,
    { action: "REPLACE", params: { num: 1, den: 2 }, version: set.json.version });
  expect(changed.status).toBe(200);
  expect((await api(dm.page, "PUT", `/api/crafting/rulesets/${set.json.id}/shares/${id}`, { userIds: [me.id] })).status).toBe(200);

  // En el fabricador personalizado lo ve como recibido y de solo lectura.
  await pj.page.goto("/herramientas/fabricacion");
  await pj.page.getByRole("tab", { name: "Personalizado" }).click();
  await pj.page.getByRole("region", { name: "Me los mandaron" }).getByRole("button", { name: /Abrir/ }).click();
  await expect(pj.page.getByText(/Podés calcular con él, pero no cambiarlo/)).toBeVisible();
  await pj.page.locator("#tab-rs-rules").click();
  await expect(pj.page.getByRole("button", { name: "Cambiar valores" })).toHaveCount(0);
  await expect(pj.page.getByRole("tab", { name: "Compartir" })).toHaveCount(0);

  // En la campaña lo elige y la fabricación guarda con qué reglas se calculó.
  await pj.page.goto(`/campanas/${id}?tab=fabricacion`);
  await pj.page.getByRole("tab", { name: "Nueva fabricación" }).click();
  await pj.page.getByLabel("Reglas", { exact: true }).selectOption({ label: "Reglas de la mesa" });
  await expect(pj.page.getByText("Calculás con «Reglas de la mesa»")).toBeVisible();
  await sword(pj.page);
  await pj.page.getByRole("button", { name: "Usar en la campaña" }).click();
  await expect(pj.page.getByText("Se cobra al empezar: 7,5 po")).toBeVisible();
  await pj.page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(pj.page.getByText("Reglas personalizadas: «Reglas de la mesa»")).toBeVisible();
  await expect(pj.page.getByText("Cambiadas: R-MUN-11")).toBeVisible();
  expect(await axe(pj.page)).toEqual([]);
});
