import { expect, type Locator, type Page } from "@playwright/test";

export const PASSWORD = "Prueba1234!";

export type E2EUser = { username: string; email: string };

/** Usuario ficticio y único: nunca se usan datos reales. */
export const newUser = (tag: string): E2EUser => {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { username: `e2e_${tag}_${id}`, email: `e2e_${tag}_${id}@example.com` };
};

export async function register(page: Page, user: E2EUser) {
  await page.goto("/register");
  await page.getByLabel("Nombre de usuario").fill(user.username);
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill(PASSWORD);
  await page.getByLabel("Repetir contraseña").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /Leí y acepto/ }).check();
  await page.getByRole("button", { name: "Crear cuenta" }).last().click();
  await expect(page).not.toHaveURL(/\/register/);
}

export async function login(page: Page, user: E2EUser, password = PASSWORD) {
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill(password);
  await page.locator("form").getByRole("button", { name: "Iniciar sesión" }).click();
}

/** Abre una herramienta en una ventana desde el desplegable «Abrir en…» de su grupo (revisión de UX, Etapa 1). */
export async function openIn(group: Locator, option: "Ventana flotante" | "Otra ventana") {
  await group.getByRole("button", { name: "Abrir en…" }).click();
  await group.getByRole("button", { name: new RegExp(`^${option}`) }).click();
}
