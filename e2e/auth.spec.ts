import { expect, test } from "@playwright/test";
import { login, newUser, register } from "./helpers";

test("E-03 una ruta privada sin sesión lleva al login y vuelve después", async ({ page }) => {
  const user = newUser("ret");
  await register(page, user);
  await page.context().clearCookies();

  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/login\?next=%2Fperfil/);
  await login(page, user);
  await expect(page).toHaveURL(/\/perfil$/);
  await expect(page.getByText(user.email).first()).toBeVisible();
});

test("E-04 errores de login, registro duplicado y código inexistente", async ({ page }) => {
  const user = newUser("err");
  await register(page, user);

  await page.goto("/campanas");
  await page.getByRole("button", { name: "Unirme con código" }).first().click();
  await page.getByLabel("Código de invitación").fill("GM-NOEXISTE");
  await page.getByRole("dialog").getByRole("button", { name: "Unirme" }).click();
  await expect(page.getByRole("dialog").getByText("No existe una campaña activa con ese código")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Código de invitación" })).toHaveAttribute("aria-invalid", "true");

  await page.context().clearCookies();

  await page.goto("/login");
  await login(page, user, "Incorrecta123");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/register");
  await page.getByLabel("Nombre de usuario").fill(user.username + "x");
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill("Prueba1234!");
  await page.getByLabel("Repetir contraseña").fill("Prueba1234!");
  await page.getByRole("button", { name: "Crear cuenta" }).last().click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page).toHaveURL(/\/register/);
});

test("E-03b cerrar sesión invalida la sesión también en otros navegadores", async ({ browser }) => {
  const user = newUser("out");
  const c1 = await browser.newContext();
  const p1 = await c1.newPage();
  await register(p1, user);
  const c2 = await browser.newContext();
  const p2 = await c2.newPage();
  await p2.goto("/login");
  await login(p2, user);
  // Sin "next", el login lleva al inicio (el dashboard).
  await expect(p2).toHaveURL(/\/$/);

  await p1.getByRole("button", { name: user.username }).first().click();
  await p1.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(p1).toHaveURL(/\/login/);
  await p1.goto("/campanas");
  await expect(p1).toHaveURL(/\/login\?next=/);

  // El otro navegador conserva la cookie, pero el backend ya no la acepta.
  const me = await p2.request.get("/auth/me");
  expect(me.status()).toBe(401);
  await c1.close();
  await c2.close();
});

test("E-04b la validación del formulario frena el envío", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Email").fill("no-es-email");
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill("debil");
  await page.getByRole("button", { name: "Crear cuenta" }).last().click();
  await expect(page.getByText("El email no es válido.")).toBeVisible();
  await expect(page.getByText("Usá al menos 8 caracteres.")).toBeVisible();
  await expect(page).toHaveURL(/\/register/);
});

test("E-12 baja de cuenta: confirma con la contraseña, cierra la sesión y no deja volver a entrar", async ({ page }) => {
  const user = newUser("baja");
  await register(page, user);
  await page.goto("/perfil");
  await page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Ingresá tu contraseña para confirmar").fill("Otra1234!");
  await dialog.getByRole("button", { name: "Eliminar definitivamente" }).click();
  await expect(dialog.getByText("La contraseña no es correcta")).toBeVisible();
  await dialog.getByLabel("Ingresá tu contraseña para confirmar").fill("Prueba1234!");
  await dialog.getByRole("button", { name: "Eliminar definitivamente" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill("Prueba1234!");
  await page.locator("form").getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
