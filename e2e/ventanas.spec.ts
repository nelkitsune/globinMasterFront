import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/** Etapa 2 de la reforma: ventanas flotantes, ventanas independientes y combate por campaña. */

async function addCombatant(scope: Page, root: ReturnType<Page["getByRole"]> | Page, name: string, hp = "10") {
  await root.getByRole("button", { name: "Agregar al combate" }).first().click();
  const dialog = scope.getByRole("dialog", { name: "Agregar al combate" });
  await dialog.getByLabel("Nombre").fill(name);
  await dialog.getByLabel("Puntos de golpe").fill(hp);
  await dialog.locator("#form-combatiente").evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(dialog).toBeHidden();
}

async function createCampaign(page: Page, name: string) {
  await page.goto("/campanas");
  await page.getByRole("button", { name: "Nueva campaña" }).first().click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill(name);
  await page.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(page).toHaveURL(/\/campanas\/\d+$/);
  return Number(page.url().split("/").pop());
}

const axe = async (page: Page) => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

test("RF2-01 varias ventanas flotantes: se mueven, se redimensionan, se minimizan y siguen al navegar", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/herramientas");
  await page.getByRole("group", { name: "Abrir Gestor de tiradas" }).getByRole("button", { name: "Ventana flotante" }).click();
  await page.getByRole("group", { name: "Abrir Gestor de iniciativa" }).getByRole("button", { name: "Ventana flotante" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(2);

  const ini = page.getByRole("dialog", { name: "Gestor de iniciativa" });
  await addCombatant(page, ini, "Goblin");
  await expect(ini.getByRole("listitem")).toHaveCount(1);

  const before = (await ini.boundingBox())!;
  const header = (await ini.locator("header").boundingBox())!;
  await page.mouse.move(header.x + 200, header.y + 15);
  await page.mouse.down();
  await page.mouse.move(header.x - 100, header.y + 115, { steps: 5 });
  await page.mouse.up();
  const moved = (await ini.boundingBox())!;
  expect(Math.round(moved.x - before.x)).toBe(-300);
  expect(Math.round(moved.y - before.y)).toBe(100);

  await page.mouse.move(moved.x + moved.width - 4, moved.y + moved.height - 4);
  await page.mouse.down();
  await page.mouse.move(moved.x + moved.width - 104, moved.y + moved.height - 54, { steps: 5 });
  await page.mouse.up();
  const resized = (await ini.boundingBox())!;
  expect(Math.round(moved.width - resized.width)).toBe(100);

  // Tocar la de tiradas la pasa adelante.
  const dice = page.getByRole("dialog", { name: "Gestor de tiradas" });
  await dice.locator("header h2").click();
  const z = async (name: string) => Number(await page.getByRole("dialog", { name }).evaluate((el) => getComputedStyle(el).zIndex));
  expect(await z("Gestor de tiradas")).toBeGreaterThan(await z("Gestor de iniciativa"));

  await page.getByRole("button", { name: "Minimizar Gestor de tiradas" }).click();
  await expect(dice).toBeHidden();
  const bar = page.getByRole("navigation", { name: "Ventanas minimizadas" });
  await expect(bar.getByRole("button", { name: "Restaurar Gestor de tiradas" })).toBeVisible();

  // Navegando (y recargando) siguen abiertas, con el mismo lugar y el mismo combate.
  await page.getByRole("link", { name: "Inicio" }).first().click();
  await expect(ini.getByText("Goblin")).toBeVisible();
  await page.reload();
  await expect(ini.getByText("Goblin")).toBeVisible();
  expect(Math.round((await ini.boundingBox())!.x)).toBe(Math.round(resized.x));
  await bar.getByRole("button", { name: "Restaurar Gestor de tiradas" }).click();
  await expect(dice).toBeVisible();
  await page.getByRole("button", { name: "Cerrar Gestor de tiradas" }).click();
  await expect(dice).toHaveCount(0);
});

test("RF2-02 la ventana independiente comparte el combate y sigue sola si se cierra la principal", async ({ page, context }) => {
  await page.goto("/herramientas/iniciativa");
  await addCombatant(page, page, "Orco");
  const [popup] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("group", { name: "Abrir Gestor de iniciativa" }).getByRole("button", { name: "Otra ventana" }).click(),
  ]);
  await expect(popup).toHaveURL(/\/ventana\/iniciativa$/);
  await expect(popup.getByRole("heading", { level: 1, name: "Gestor de iniciativa" })).toBeVisible();
  await expect(popup.getByRole("navigation", { name: "Principal" })).toHaveCount(0);
  await expect(popup.getByText("Orco")).toBeVisible();

  // Cambios en las dos direcciones.
  await popup.getByRole("button", { name: "Tirar iniciativa" }).click();
  await expect(page.getByRole("button", { name: "Volver a tirar iniciativa" })).toBeVisible();
  await addCombatant(page, page, "Kobold");
  await expect(popup.getByText("Kobold")).toBeVisible();

  await page.close();
  await addCombatant(popup, popup, "Trasgo");
  await expect(popup.getByRole("listitem")).toHaveCount(3);
});

test("RF2-03 el combate de la campaña se guarda, se sigue desde otro dispositivo y se puede empezar de cero", async ({ page, browser }) => {
  const dm = newUser("dm2");
  await register(page, dm);
  const name = `Mesa ${dm.username.slice(-5)}`;
  const id = await createCampaign(page, name);

  const tools = page.getByRole("region", { name: "Herramientas de la campaña" }).getByRole("group", { name: /Abrir Gestor de iniciativa/ });
  await tools.getByRole("link", { name: "En la página" }).click();
  await expect(page).toHaveURL(new RegExp(`/herramientas/iniciativa\\?campana=${id}$`));
  await expect(page.getByText(`Combate de ${name}`)).toBeVisible();
  await addCombatant(page, page, "Ogro", "30");
  await expect(page.getByRole("status").filter({ hasText: "Guardado" })).toBeVisible();

  // Otro dispositivo: otro navegador sin nada en memoria ni en el almacenamiento local.
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto(`/ventana/iniciativa?campana=${id}`);
  await expect(p2).toHaveURL(/\/login\?next=/);
  await p2.getByLabel("Email").fill(dm.email);
  await p2.getByRole("textbox", { name: "Contraseña", exact: true }).fill("Prueba1234!");
  await p2.locator("form").getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(p2).toHaveURL(new RegExp(`/ventana/iniciativa\\?campana=${id}$`));
  await expect(p2.getByText("Ogro")).toBeVisible();

  await p2.getByRole("button", { name: "Empezar de cero" }).click();
  await p2.getByRole("dialog").getByRole("button", { name: "Empezar de cero" }).click();
  await expect(p2.getByText("Combate borrado")).toBeVisible();
  await other.close();

  // El primer dispositivo tenía la versión anterior: al guardar recibe 409 y carga la del backend.
  await page.getByRole("button", { name: "Tirar iniciativa" }).click();
  await expect(page.getByText("Ogro")).toHaveCount(0);
  const status = await page.evaluate(async (cid) => (await fetch(`/api/campaigns/${cid}/encounter`)).status, id);
  expect(status).toBe(204);
});

test("RF2-04 un jugador no puede usar el combate de la campaña aunque abra la URL", async ({ browser }) => {
  const ctxA = await browser.newContext();
  const pageA = await ctxA.newPage();
  await register(pageA, newUser("dm3"));
  const id = await createCampaign(pageA, "Mesa con secretos");
  await pageA.goto(`/herramientas/iniciativa?campana=${id}`);
  await addCombatant(pageA, pageA, "Lich secreto");
  await expect(pageA.getByRole("status").filter({ hasText: "Guardado" })).toBeVisible();
  const code = await pageA.evaluate(async (cid) => (await (await fetch(`/api/campaigns/${cid}`)).json()).joinCode as string, id);

  const ctxB = await browser.newContext();
  const pageB = await ctxB.newPage();
  await register(pageB, newUser("pj3"));
  await pageB.goto("/campanas");
  await pageB.getByRole("button", { name: "Unirme con código" }).first().click();
  await pageB.getByRole("textbox", { name: "Código de invitación" }).fill(code);
  await pageB.getByRole("dialog").getByRole("button", { name: "Unirme" }).click();
  await expect(pageB).toHaveURL(new RegExp(`/campanas/${id}$`));
  // Etapa 4: el jugador ve las herramientas de la campaña, pero solo el gestor de tiradas.
  await expect(pageB.getByRole("region", { name: "Herramientas de la campaña" }).getByRole("group", { name: /Abrir Gestor de tiradas/ })).toBeVisible();
  await expect(pageB.getByRole("group", { name: /Abrir Gestor de iniciativa/ })).toHaveCount(0);

  await pageB.goto(`/ventana/iniciativa?campana=${id}`);
  await expect(pageB.getByText("Solo el director de la campaña")).toBeVisible();
  await expect(pageB.getByText("Lich secreto")).toHaveCount(0);
  const res = await pageB.request.get(`/api/campaigns/${id}/encounter`);
  expect(res.status()).toBe(403);
  expect(await res.text()).not.toContain("Lich");
  await ctxA.close();
  await ctxB.close();
});

test("RF2-05 cerrar sesión en una ventana la cierra en las otras; ventanas sin violaciones de axe", async ({ page, context }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const user = newUser("multi");
  await register(page, user);
  const id = await createCampaign(page, "Mesa multiventana");

  // axe: una ventana flotante abierta sobre la página y la ventana independiente.
  await page.getByRole("region", { name: "Herramientas de la campaña" }).getByRole("group", { name: /Abrir Gestor de iniciativa/ }).getByRole("button", { name: "Ventana flotante" }).click();
  await expect(page.getByRole("dialog", { name: /Gestor de iniciativa · Mesa multiventana/ })).toBeVisible();
  await expect(page.getByRole("dialog").getByText("Combate de Mesa multiventana")).toBeVisible();
  expect(await axe(page), "axe con ventana flotante").toEqual([]);

  const popup = await context.newPage();
  await popup.goto(`/ventana/iniciativa?campana=${id}`);
  await expect(popup.getByText("Combate de Mesa multiventana")).toBeVisible();
  await popup.waitForLoadState("networkidle");
  expect(await axe(popup), "axe en /ventana/iniciativa").toEqual([]);

  // Cerrar sesión en la principal: la otra ventana se entera sin recargar y vuelve al login.
  await page.getByRole("button", { name: user.username }).first().click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("dialog", { name: /Gestor de iniciativa · / })).toHaveCount(0);
  await expect(popup).toHaveURL(/\/login\?next=/);
});
