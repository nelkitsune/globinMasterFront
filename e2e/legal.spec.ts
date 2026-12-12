import { expect, test } from "@playwright/test";
import { PASSWORD, newUser } from "./helpers";

// LG-03
test("LG-03 los documentos legales se abren desde el pie y muestran el aviso de Paizo", async ({ page }) => {
  await page.goto("/biblioteca/pathfinder/conjuros");
  const footer = page.locator("footer");
  await expect(footer.getByText("uses trademarks and/or copyrights owned by Paizo Inc.")).toBeVisible();
  await footer.getByRole("link", { name: "Términos y condiciones" }).click();
  await expect(page).toHaveURL(/\/legal\/terminos$/);
  await expect(page.getByRole("heading", { level: 1, name: "Términos y condiciones" })).toBeVisible();
  // Mientras falten datos del titular, la página se marca como borrador.
  await expect(page.getByText("Borrador pendiente de revisión legal")).toBeVisible();

  // El enlace "Contacto" del pie lleva a la sección de contacto de los términos.
  await footer.getByRole("link", { name: "Contacto" }).click();
  await expect(page).toHaveURL(/\/legal\/terminos#contacto$/);
  await expect(page.locator("#contacto")).toBeInViewport();

  // "Licencias" lleva a la OGL con la sección 15 de cada libro; "Acerca de", a la presentación del sitio.
  await footer.getByRole("link", { name: "Licencias y créditos" }).click();
  await expect(page).toHaveURL(/\/legal\/licencias$/);
  await expect(page.getByRole("heading", { level: 1, name: "Licencias y créditos" })).toBeVisible();
  await expect(page.getByText("Pathfinder Roleplaying Game Core Rulebook", { exact: false }).first()).toBeVisible();
  await footer.getByRole("link", { name: "Acerca de" }).click();
  await expect(page).toHaveURL(/\/acerca$/);
  await expect(page.getByRole("heading", { level: 1, name: "Acerca de Goblin Master" })).toBeVisible();
  // Sin AdSense configurado no hay anuncios ni el enlace de preferencias de privacidad.
  await page.goto("/biblioteca/pathfinder/conjuros");
  await expect(page.locator("ins.adsbygoogle")).toHaveCount(0);
  await expect(footer.getByRole("button", { name: "Preferencias de privacidad" })).toHaveCount(0);

  // Un documento que no existe da 404.
  const res = await page.goto("/legal/no-existe");
  expect(res?.status()).toBe(404);
});

// LG-04
test("LG-04 no se puede crear una cuenta sin aceptar los términos", async ({ page }) => {
  const user = newUser("terms");
  await page.goto("/register");
  await page.getByLabel("Nombre de usuario").fill(user.username);
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill(PASSWORD);
  await page.getByLabel("Repetir contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).last().click();

  const checkbox = page.getByRole("checkbox", { name: /Leí y acepto/ });
  await expect(page.getByText("Para crear la cuenta tenés que aceptar")).toBeVisible();
  await expect(checkbox).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/register$/);

  // Los enlaces del texto abren los documentos en otra pestaña, sin perder el formulario.
  await expect(page.getByRole("link", { name: "Términos y condiciones" }).first()).toHaveAttribute("target", "_blank");

  await checkbox.check();
  await page.getByRole("button", { name: "Crear cuenta" }).last().click();
  await expect(page).not.toHaveURL(/\/register/);
});
