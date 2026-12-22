import { expect, test } from "@playwright/test";
import { newUser, register } from "./helpers";

/** Etapa 1 de la reforma: navegación por secciones, dashboard y rutas nuevas. */

test("RF1-01 el dashboard muestra las campañas activas y las últimas abiertas", async ({ page }) => {
  const user = newUser("dash");
  await register(page, user);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: `Hola, ${user.username}` })).toBeVisible();
  const recent = page.getByRole("region", { name: "Seguí donde quedaste" });
  await expect(recent.getByText(/Cuando abras una campaña/)).toBeVisible();

  const name = `Mesa ${user.username.slice(-5)}`;
  await page.getByRole("button", { name: "Nueva campaña" }).first().click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill(name);
  await page.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(page).toHaveURL(/\/campanas\/\d+$/);
  const campaignUrl = page.url();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

  await page.getByRole("navigation", { name: "Principal" }).first().getByRole("link", { name: "Inicio" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(recent.getByRole("link", { name: new RegExp(name) })).toBeVisible();
  const active = page.getByRole("region", { name: "Campañas activas" });
  await expect(active.getByRole("link", { name, exact: true })).toBeVisible();

  // Acceso directo a los participantes de la campaña.
  await active.getByRole("link", { name: `Participantes de ${name}` }).click();
  await expect(page).toHaveURL(`${campaignUrl}?tab=jugadores`);
  await expect(page.getByRole("tab", { name: /Jugadores/ })).toHaveAttribute("aria-selected", "true");
});

test("RF1-02 Mis campañas separa activas y archivadas con sus totales", async ({ page }) => {
  await register(page, newUser("tot"));
  await page.goto("/campanas");
  await expect(page.getByRole("heading", { level: 1, name: "Mis campañas" })).toBeVisible();
  const filtros = page.getByRole("group", { name: "Estado" });
  await expect(filtros.getByRole("button", { name: "Activas (0)" })).toBeVisible();
  await expect(filtros.getByRole("button", { name: "Archivadas (0)" })).toBeVisible();
});

test("RF1-03 las rutas viejas redirigen directo a la nueva", async ({ request }) => {
  const cases: Array<[string, string]> = [
    ["/conjuros/885", "/biblioteca/pf1/conjuros/885"],
    ["/conjuros/clase/3", "/biblioteca/pf1/conjuros/clase/3"],
    ["/dotes", "/biblioteca/pf1/dotes"],
    ["/reglas/1", "/biblioteca/pf1/reglas/1"],
    ["/reglas-caseras", "/biblioteca/contenido-casero"],
    ["/iniciativa", "/herramientas/iniciativa"],
    ["/spells/885", "/biblioteca/pf1/conjuros/885"],
    ["/dashboard", "/"],
    // Codex (2026-12-13): la edición pasa a la ruta.
    ["/biblioteca/pathfinder/dotes/12", "/biblioteca/pf1/dotes/12"],
    ["/biblioteca/pathfinder/conjuros", "/biblioteca/pf1/conjuros"],
  ];
  for (const [from, to] of cases) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(new URL(res.headers()["location"], "http://x").pathname, from).toBe(to);
  }
});

test("RF1-04 los desplegables de la barra funcionan con el teclado", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Principal" }).first();
  const button = nav.getByRole("button", { name: /Biblioteca/ });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("link", { name: "Reglas" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();

  await page.keyboard.press("Enter");
  await nav.getByRole("link", { name: "Dotes" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/dotes$/);
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("RF1-05 otros sistemas avisa que viene más adelante (D&D y las tiradas ya no)", async ({ page }) => {
  const res = await page.goto("/biblioteca/otros-sistemas");
  expect(res?.status()).toBe(200);
  await expect(page.getByText("Próximamente").first()).toBeVisible();
  // D&D (Codex, 2026-12-13): sus ediciones tienen lista, aunque todavía sin contenido oficial.
  await page.goto("/biblioteca/dnd");
  await expect(page.getByText("Próximamente")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Conjuros/ }).first()).toHaveAttribute("href", "/biblioteca/dnd5-2014/conjuros");
  await page.goto("/herramientas/tiradas");
  await expect(page.getByText("Próximamente")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: /Fórmula/ })).toBeVisible();
});
