import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, newUser, register } from "./helpers";

/** Texto accesible del elemento con foco, para seguir la navegación con Tab. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el ? (el.getAttribute("aria-label") || el.textContent || "").trim() : "";
  });

/** Aprieta Tab hasta que el foco caiga en un elemento que cumpla `match` (máximo `max` veces). */
async function tabUntil(page: Page, match: (text: string) => boolean, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    if (match(await focused(page))) return;
  }
  throw new Error("No se llegó con Tab al elemento buscado");
}

// A11Y-01
test("A11Y-01 el primer Tab ofrece saltar al contenido y lleva al main", async ({ page }) => {
  await page.goto("/biblioteca/pathfinder/conjuros");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contenido$/);
  // El siguiente Tab cae dentro del contenido, no en la barra de navegación.
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("main"))).toBe(true);
});

// A11Y-02
test("A11Y-02 iniciar sesión solo con el teclado", async ({ page, browser }) => {
  const user = newUser("kbd");
  const ctx = await browser.newContext();
  await register(await ctx.newPage(), user);
  await ctx.close();

  await page.goto("/login");
  await page.getByLabel("Email").focus();
  await page.keyboard.type(user.email);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Contraseña", exact: true })).toBeFocused();
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press("Enter");
  await expect(page).not.toHaveURL(/\/login/);
});

// A11Y-03
test("A11Y-03 modal con teclado: foco adentro, Tab no se escapa, Esc cierra y devuelve el foco", async ({ page }) => {
  await register(page, newUser("modal"));
  await page.goto("/campanas");
  const trigger = page.getByRole("button", { name: "Nueva campaña" }).first();
  await trigger.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // El resto de la página queda inerte mientras el modal está abierto.
  await expect(page.locator("main")).toHaveAttribute("inert", "");
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((d) => d.contains(document.activeElement)), `Tab ${i + 1} sigue en el modal`).toBe(true);
  }
  await page.keyboard.press("Shift+Tab");
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator("main")).not.toHaveAttribute("inert");
});

// A11Y-04
test("A11Y-04 buscar un conjuro y abrir la ficha con el teclado", async ({ page }) => {
  await page.goto("/biblioteca/pathfinder/conjuros");
  await page.getByLabel("Buscar conjuro por nombre").first().focus();
  await page.keyboard.type("Bola de fuego");
  await expect(page.getByRole("link", { name: /Bola de fuego/ }).first()).toBeVisible();
  await tabUntil(page, (t) => t.startsWith("Bola de fuego"));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Bola de fuego" })).toBeVisible();
});
