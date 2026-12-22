import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/**
 * FE-17..19: fabricación sin campaña (Etapa 7). Diseños guardados con un perfil propio, enlace compartido (el pedido
 * en el fragmento, abierto sin sesión), exportar e importar el JSON, e imprimir.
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

const next = (page: Page) => page.getByRole("button", { name: "Siguiente", exact: true }).click();

/** Espada larga de la biblioteca con +10 en Artesanía (armas), hasta el resultado (EM-1). */
async function longsword(page: Page) {
  await page.goto("/herramientas/fabricacion");
  await next(page);
  await page.getByRole("searchbox", { name: "Buscar en la biblioteca" }).fill("Espada larga");
  await page.getByRole("radio", { name: /^Espada larga · Marcial/ }).first().click();
  await expect(page.getByRole("complementary", { name: "Vista previa" })).toContainText("15 po");
  await next(page);
  await next(page);
  await page.getByLabel(/Bonificador de Artesanía \(armas\)/).fill("10");
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
}

test("FE-17 guardar un diseño con un perfil propio, abrirlo recalculado y editarlo en el asistente", async ({ browser }) => {
  const { context, page } = await newSession(browser, "disF");
  const profile = await api(page, "POST", "/api/crafting/profiles", { name: "Herrera", data: { skillBonuses: { "craft.weapons": 12 } } });
  expect(profile.status).toBe(201);
  await longsword(page);

  await page.getByRole("button", { name: "Guardar diseño" }).click();
  const dialog = page.getByRole("dialog", { name: "Guardar diseño" });
  await expect(dialog.getByLabel(/Nombre/)).toHaveValue("Espada larga");
  await dialog.getByLabel("Perfil del fabricante").selectOption({ label: "Herrera" });
  await expect(dialog.getByText("Con tu perfil")).toBeVisible();
  await dialog.getByLabel("Nota").fill("Para la sesión 3");
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Diseño guardado.")).toBeVisible();

  await page.getByRole("tab", { name: "Diseños" }).click();
  await page.getByRole("button", { name: /Espada larga/ }).click();
  await expect(page.getByRole("heading", { name: "Espada larga", level: 2 })).toBeVisible();
  await expect(page.getByText("Perfil: Herrera")).toBeVisible();
  await expect(page.getByText("Para la sesión 3")).toBeVisible();
  await expect(page.getByText("Materia prima del objeto: 15 po × 1/3 = 5 po.")).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // Editar: el asistente vuelve con el borrador, se recalcula y se guardan los cambios en el mismo diseño.
  await page.getByRole("button", { name: "Editar en el asistente" }).click();
  await expect(page.getByText("Estás editando el diseño «Espada larga».")).toBeVisible();
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await page.getByRole("button", { name: "Guardar el diseño" }).click();
  const edit = page.getByRole("dialog", { name: "Guardar el diseño" });
  await edit.getByLabel(/Nombre/).fill("Espada larga de Herrera");
  await edit.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Diseño actualizado.")).toBeVisible();
  const list = await api(page, "GET", "/api/crafting/designs");
  expect(list.json.map((d: { name: string; version: number }) => [d.name, d.version])).toEqual([["Espada larga de Herrera", 1]]);
  await context.close();
});

test("FE-18 el enlace compartido lleva el pedido en el fragmento y se abre sin sesión", async ({ browser }) => {
  const owner = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await owner.newPage();
  await longsword(page);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  const link = await page.getByLabel("Enlace para compartir").inputValue();
  expect(link).toMatch(/\/herramientas\/fabricacion\/compartido#d=[A-Za-z0-9_-]+$/);
  // Sin sesión no se ofrece guardar.
  await expect(page.getByRole("button", { name: "Guardar diseño" })).toHaveCount(0);

  const guest = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const other = await guest.newPage();
  await other.goto(link);
  await expect(other.getByRole("heading", { name: "Fabricación compartida", level: 1 })).toBeVisible();
  await expect(other.getByRole("heading", { name: "Espada larga", level: 2 })).toBeVisible();
  await expect(other.getByText("Materia prima del objeto: 15 po × 1/3 = 5 po.")).toBeVisible();
  await expect(other.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await axe(other)).toEqual([]);

  await other.goto("/herramientas/fabricacion/compartido#d=roto");
  await expect(other.getByRole("heading", { name: "El enlace no es válido" })).toBeVisible();
  await owner.close();
  await guest.close();
});

test("FE-19 exportar e importar el JSON de un diseño; la impresión oculta la navegación y agrega la hoja", async ({ browser }) => {
  const { context, page } = await newSession(browser, "impF");
  await longsword(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar JSON" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("espada-larga.fabricacion.json");
  const text = await readFile(await file.path(), "utf-8");
  expect(JSON.parse(text)).toMatchObject({ format: "goblin-master/crafting-design", v: 1, edition: "PF1E", kind: "MUNDANE" });

  // Imprimir: sin barra, pestañas ni botones; con la hoja (reglas y aviso de Paizo).
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header.sticky")).toBeHidden();
  await expect(page.getByRole("tablist")).toBeHidden();
  await expect(page.getByRole("button", { name: "Imprimir" })).toBeHidden();
  const sheet = page.locator("[data-print-only]");
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("Espada larga");
  await expect(sheet).toContainText("Reglas usadas");
  await expect(sheet).toContainText(/R-MUN-\d+ v\d+ — .+, pág\. \d+/);
  await expect(sheet).toContainText("Goblin Master uses trademarks and/or copyrights owned by Paizo Inc.");
  await page.emulateMedia({ media: "screen" });
  await expect(sheet).toBeHidden();

  // Importar en la pestaña de diseños.
  await page.getByRole("tab", { name: "Diseños" }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: "espada.json", mimeType: "application/json", buffer: Buffer.from(text) });
  const dialog = page.getByRole("dialog", { name: "Guardar diseño" });
  await expect(dialog.getByLabel(/Nombre/)).toHaveValue("Espada larga");
  await expect(dialog.getByText("5 po")).toBeVisible();
  await dialog.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Espada larga", level: 2 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Editar en el asistente" })).toBeVisible();
  await context.close();
});
