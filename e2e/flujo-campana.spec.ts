import { expect, test, type Page } from "@playwright/test";
import { login, newUser, register } from "./helpers";

/** Errores de consola de la página (E-11). Se ignoran los 4xx esperados del backend. */
function trackConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && !/status of 4\d\d/.test(msg.text())) errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

test("E-01 flujo completo: registro, campaña, invitación, personaje, XP y archivado (E-02 y E-11)", async ({ browser }) => {
  test.setTimeout(180_000);
  const a = newUser("dm");
  const b = newUser("pj");
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();
  const consoleA = trackConsole(pageA);
  const consoleB = trackConsole(pageB);
  const campaignName = `Campaña ${a.username.slice(-6)}`;

  // A se registra, ve su perfil y crea una campaña.
  await register(pageA, a);
  await pageA.goto("/perfil");
  await expect(pageA.getByText(a.email).first()).toBeVisible();
  await pageA.goto("/campanas");
  await pageA.getByRole("button", { name: "Nueva campaña" }).first().click();
  await pageA.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill(campaignName);
  await pageA.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(pageA).toHaveURL(/\/campanas\/\d+$/);
  const campaignId = pageA.url().split("/").pop();
  await expect(pageA.getByRole("heading", { name: campaignName })).toBeVisible();
  const code = (await pageA.getByText(/^GM-[A-Z0-9]+$/).first().textContent())!.trim();

  // B se registra y se une con el código.
  await register(pageB, b);
  await pageB.goto("/campanas");
  await pageB.getByRole("button", { name: "Unirme con código" }).first().click();
  await pageB.getByRole("textbox", { name: "Código de invitación" }).fill(code);
  await pageB.getByRole("dialog").getByRole("button", { name: "Unirme" }).click();
  await expect(pageB).toHaveURL(new RegExp(`/campanas/${campaignId}$`));
  await expect(pageB.getByRole("heading", { name: campaignName })).toBeVisible();
  await expect(pageB.getByText("Jugás en esta campaña")).toBeVisible();

  // B no ve los controles del director (E-02).
  await expect(pageB.getByRole("button", { name: "Archivar" })).toHaveCount(0);
  await expect(pageB.getByRole("button", { name: "Editar" })).toHaveCount(0);
  await expect(pageB.getByRole("button", { name: "Nuevo personaje" })).toHaveCount(0);

  // ...ni puede editar la campaña llamando directo a la API con su sesión (E-02).
  // La sesión es una cookie HttpOnly: el JavaScript de la página no la ve.
  expect(await pageB.evaluate(() => document.cookie)).not.toContain("gm_session");
  expect(await pageB.evaluate(() => JSON.stringify(window.localStorage))).not.toMatch(/eyJ/);
  const xsrf = (await ctxB.cookies()).find((c) => c.name === "XSRF-TOKEN")?.value ?? "";
  const hack = await pageB.request.patch(`/api/campaigns/${campaignId}`, {
    headers: { "X-XSRF-TOKEN": xsrf },
    data: { name: "Hackeada" },
  });
  expect(hack.status()).toBe(403);
  // Sin el token CSRF, la misma petición se rechaza aunque lleve la cookie de sesión.
  const sinCsrf = await pageB.request.patch(`/api/campaigns/${campaignId}`, { data: { name: "Hackeada" } });
  expect(sinCsrf.status()).toBe(403);

  // ...ni entrar a la administración (E-02).
  await pageB.goto("/admin");
  await expect(pageB).not.toHaveURL(/\/admin$/);

  // A ve al jugador nuevo y le crea un personaje.
  await pageA.reload();
  await pageA.getByRole("tab", { name: /Jugadores/ }).click();
  await expect(pageA.getByText(b.username)).toBeVisible();
  await pageA.getByRole("tab", { name: "Personajes" }).click();
  await pageA.getByRole("button", { name: "Nuevo personaje" }).first().click();
  const charForm = pageA.getByRole("dialog");
  await charForm.getByRole("textbox", { name: "Nombre" }).fill("Toribio el Audaz");
  await charForm.getByRole("combobox", { name: "Pertenece a" }).selectOption({ label: b.username });
  await charForm.getByRole("spinbutton", { name: "Puntos de golpe máximos" }).fill("24");
  await charForm.getByRole("spinbutton", { name: "Modificador de iniciativa" }).fill("3");
  await charForm.getByRole("button", { name: "Crear personaje" }).click();
  await expect(pageA.getByText("Toribio el Audaz").first()).toBeVisible();

  // A registra experiencia.
  await pageA.getByRole("tab", { name: "Experiencia" }).click();
  await pageA.getByRole("button", { name: "Registrar experiencia" }).first().click();
  const xpForm = pageA.getByRole("dialog");
  await xpForm.getByRole("spinbutton", { name: "Experiencia por personaje" }).fill("600");
  await xpForm.getByRole("button", { name: "Toribio el Audaz" }).click();
  await xpForm.getByRole("button", { name: "Registrar" }).click();
  await expect(pageA.getByText("+600 PX").first()).toBeVisible();

  // B ve su personaje y la experiencia, en solo lectura.
  await pageB.goto(`/campanas/${campaignId}`);
  await expect(pageB.getByText("Toribio el Audaz").first()).toBeVisible();
  await pageB.getByRole("tab", { name: "Experiencia" }).click();
  await expect(pageB.getByText("+600 PX").first()).toBeVisible();
  await expect(pageB.getByRole("button", { name: "Registrar experiencia" })).toHaveCount(0);

  // A archiva la campaña y B la ve como archivada.
  await pageA.getByRole("button", { name: "Archivar" }).click();
  await pageA.getByRole("dialog").getByRole("button", { name: "Archivar" }).click();
  await expect(pageA.getByText("Archivada").first()).toBeVisible();
  await pageB.goto("/campanas");
  await pageB.getByRole("button", { name: "Archivadas" }).click().catch(() => pageB.getByRole("radio", { name: "Archivadas" }).click());
  await expect(pageB.getByText(campaignName)).toBeVisible();

  // E-11: sin errores de consola.
  expect(consoleA, "consola de A").toEqual([]);
  expect(consoleB, "consola de B").toEqual([]);

  await ctxA.close();
  await ctxB.close();
});

test("E-02b un usuario común no entra a la administración", async ({ page }) => {
  await register(page, newUser("noadm"));
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Administración" })).toHaveCount(0);
});

test.describe("login en otro contexto", () => {
  test("la sesión de A no se ve desde otro navegador", async ({ browser }) => {
    const a = newUser("ctx");
    const c1 = await browser.newContext();
    const p1 = await c1.newPage();
    await register(p1, a);
    const c2 = await browser.newContext();
    const p2 = await c2.newPage();
    await p2.goto("/perfil");
    await expect(p2).toHaveURL(/\/login/);
    await login(p2, a);
    await expect(p2).toHaveURL(/\/perfil$/);
    await c1.close();
    await c2.close();
  });
});
