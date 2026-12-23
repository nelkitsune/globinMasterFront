import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * FE-01..04: herramienta de fabricación, objetos mundanos (Etapa 2); FE-05..09, objetos mágicos, munición y reparación
 * (Etapa 3, D-29 y D-30); FE-10..12, venenos y objetos malditos (Etapa 4); FE-13..14, materiales especiales
 * (Etapa 5; desde la UX, Etapa 1, venenos y materiales van dentro de «Objeto mundano»); FE-22, varias unidades a la
 * vez y el d20 tirado por el servidor (mejoras, Etapa A); FE-23, requisitos del libro como casillas (mejoras, Etapa B); FE-24, aptitudes según el tipo de arma (mejoras, Etapa C);
 * FE-25, opciones según el objeto (UX, Etapa 1).
 * FE-26, el ⓘ de los campos y el conjuro de un efecto elegido de la biblioteca (UX, Etapa 2).
 * FE-27, la lista de objetos mundanos para explorar por grupos (UX, Etapa 3).
 * Sin sesión: calcular es público.
 * Los números son los ejemplos EM-1 y EM-2 de docs/internos/fabricacion/01-reglas.md.
 */

const next = (page: Page) => page.getByRole("button", { name: "Siguiente", exact: true }).click();

async function openWizard(page: Page) {
  await page.goto("/herramientas/fabricacion");
  await next(page);
  await expect(page.getByRole("heading", { name: "Objeto", level: 2 })).toBeVisible();
}

test("FE-01 espada larga de la biblioteca: precio, materia prima y media semana (EM-1)", async ({ page }) => {
  await openWizard(page);
  await page.getByRole("searchbox", { name: "Buscar en la biblioteca" }).fill("Espada larga");
  await page.getByRole("radio", { name: /^Espada larga · Marcial/ }).first().click();
  const preview = page.getByRole("complementary", { name: "Vista previa" });
  await expect(preview).toContainText("15 po");
  await expect(preview).toContainText("Artesanía (armas)");
  await next(page);
  await next(page);
  await page.getByLabel(/Bonificador de Artesanía \(armas\)/).fill("10");
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText("Materia prima del objeto: 15 po × 1/3 = 5 po.")).toBeVisible();
  await expect(page.getByRole("row", { name: /Objeto 15 po 15 20 \(éxito\) 0,5 semanas/ })).toBeVisible();
  await expect(page.getByText("Reglas oficiales")).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-02 armadura completa a mano: +10 a la CD con un 25 no avanza; sin elegir 10 se valida la tirada (EM-2)", async ({ page }) => {
  await openWizard(page);
  await page.getByLabel("Lo cargo a mano").check();
  await page.getByLabel(/Tipo de objeto/).selectOption("armorOrShield");
  await page.getByLabel(/Precio \(po\)/).fill("1500");
  await page.getByLabel(/Bonificador a la CA/).fill("9");
  await next(page);
  await next(page);
  await page.getByLabel(/Bonificador de/).fill("15");
  await next(page);
  await page.getByLabel(/Subir la CD en \+10/).check();
  await page.getByLabel("Usar una tirada").check();
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByText("La tirada va de 1 a 20.")).toBeVisible();
  await page.getByLabel("Resultado del d20").fill("10");
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByText("Tirada: 10 + 15 = 25 contra CD 29: sin progreso.")).toBeVisible();
  await expect(page.getByText("No avanza con esa tirada")).toBeVisible();
});

test("FE-04 espada larga Enorme: el libro no da el precio, se usa el multiplicador sugerido y deja de ser oficial (D-10)", async ({ page }) => {
  await openWizard(page);
  await page.getByLabel("Lo cargo a mano").check();
  await page.getByLabel(/Tipo de objeto/).selectOption("martialWeapon");
  await page.getByLabel(/Precio \(po\)/).fill("15");
  await next(page);
  await page.getByLabel(/Tamaño del arma/).selectOption("HUGE");
  await expect(page.getByText(/El libro no dice cuánto cuesta un arma de tamaño Enorme/)).toBeVisible();
  await page.getByRole("button", { name: "Usar × 4" }).click();
  await next(page);
  await page.getByLabel(/Bonificador de/).fill("10");
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText("Arma de tamaño Enorme: precio de la tabla × 4 (multiplicador elegido por vos) = 60 po.")).toBeVisible();
  await expect(page.getByText("Reglas oficiales")).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-03 la pestaña de reglas muestra fuente, página, estado y la decisión del usuario", async ({ page }) => {
  await page.goto("/herramientas/fabricacion");
  await page.getByRole("tab", { name: "Reglas", exact: true }).click();
  const size = page.getByRole("listitem").filter({ hasText: "R-MUN-33" });
  await expect(size.getByText("Verificada")).toBeVisible();
  await expect(size).toContainText("pág. 144");
  await expect(size).toContainText("D-10");
  const progress = page.getByRole("listitem").filter({ hasText: "R-MUN-12" });
  await expect(progress.getByText("Verificada")).toBeVisible();
  await expect(progress).toContainText("pág. 90");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

// ------------------------------------------------------------------ objetos mágicos (Etapa 3)

async function openMagic(page: Page) {
  await page.goto("/herramientas/fabricacion");
  await page.getByLabel(/Objeto mágico/).check();
  await next(page);
  await expect(page.getByRole("heading", { name: "Objeto", level: 2 })).toBeVisible();
}

test("FE-05 varita de bola de fuego: precio, coste, días y un requisito que impide crear (R-MAG-64)", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WAND");
  await page.getByRole("searchbox", { name: "Buscar el conjuro" }).fill("Bola de fuego");
  await page.getByRole("radio", { name: /^Bola de fuego/ }).first().click();
  const preview = page.getByRole("complementary", { name: "Vista previa" });
  await expect(preview).toContainText("11.250 po");
  await expect(preview).toContainText("5.625 po");
  await next(page);
  await page.getByLabel(/Indicar los datos del fabricante/).check();
  await page.getByLabel(/Nivel de lanzador del fabricante/).fill("5");
  await page.getByLabel(/Bonificador de la prueba/).fill("12");
  await page.getByLabel(/Tiene el conjuro/).uncheck();
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText("No se puede crear")).toBeVisible();
  await expect(page.getByText("Impide crear")).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^12 días/ })).toContainText("96 h de trabajo");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-06 espada larga +1 flamígera: bonificador efectivo +2, gran calidad incluida (D-26)", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WEAPON");
  await page.getByRole("searchbox", { name: "Buscar el arma, armadura o escudo" }).fill("Espada larga");
  await page.getByRole("radio", { name: /^Espada larga · Marcial/ }).first().click();
  await page.getByLabel(/^Flamígera/).check();
  await expect(page.getByRole("complementary", { name: "Vista previa" })).toContainText("8.315 po");
  await next(page);
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText("Objeto base (aparte)")).toBeVisible();
  await expect(page.getByText("Fórmula del libro")).toBeVisible();
});

test("FE-07 diseñador: un cinturón de +2 a una característica cuesta lo mismo que el publicado y queda como estimación", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WONDROUS");
  await page.getByLabel(/Nivel de lanzador del objeto/).fill("8");
  await page.getByLabel(/Sí \(cabeza/).check();
  await page.getByLabel(/^Efecto 1/).selectOption("abilityEnhancement");
  await page.getByLabel(/^Bonificador/).fill("2");
  await expect(page.getByRole("complementary", { name: "Vista previa" })).toContainText("4.000 po");
  await next(page);
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText(/2² × 1\.000 po = 4\.000 po/)).toBeVisible();
  await expect(page.getByText(/El precio es una estimación con la Tabla 15-29/)).toBeVisible();
  await expect(page.getByText("Incluye reglas no oficiales")).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-23 brazales de armadura +1 del libro: los requisitos son casillas y el que falta suma 5 a la CD (mejoras, Etapa B)", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WONDROUS");
  await page.getByLabel(/^Objeto publicado/).check();
  await page.getByRole("searchbox", { name: "Buscar el objeto maravilloso" }).fill("Brazales de armadura +1");
  await page.getByRole("radio", { name: /^Brazales de armadura \+1/ }).first().click();
  const preview = page.getByRole("complementary", { name: "Vista previa" });
  await expect(preview).toContainText("1.000 po");
  const base = Number((await preview.textContent())?.match(/CD:\s*(\d+)/)?.[1]);
  expect(base).toBeGreaterThan(0);
  await next(page);
  await page.getByLabel(/Indicar los datos del fabricante/).check();
  await page.getByLabel(/Nivel de lanzador del fabricante/).fill("7");
  await page.getByLabel(/Bonificador de la prueba/).fill("15");
  await page.getByLabel(/Tiene la dote/).check();
  const book = page.getByRole("group", { name: "Requisitos del libro" });
  await expect(book.getByRole("checkbox")).toHaveCount(3);
  // Cumple todo menos el conjuro (armadura de mago).
  for (const box of await book.getByRole("checkbox").all()) {
    const label = (await box.evaluate((el) => (el as HTMLInputElement).labels?.[0]?.textContent ?? "")).toLowerCase();
    if (!label.includes("armadura de mago")) await box.check();
  }
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.locator("dt", { hasText: /^CD$/ }).locator("xpath=following-sibling::dd[1]")).toHaveText(String(base + 5));
});

test("FE-24 aptitudes según el arma: el arco largo ofrece Distante y no Defensora; la espada larga, al revés (R-MAG-39)", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WEAPON");
  const search = page.getByRole("searchbox", { name: "Buscar el arma, armadura o escudo" });
  await search.fill("Arco largo");
  await page.getByRole("radio", { name: /^Arco largo · / }).first().click();
  await expect(page.getByText("Solo las de armas a distancia (Tabla 15-10).")).toBeVisible();
  await expect(page.getByLabel("Distante (+1)")).toBeVisible();
  await expect(page.getByLabel("Defensora (+1)")).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
  await search.fill("Espada larga");
  await page.getByRole("radio", { name: /^Espada larga · Marcial/ }).first().click();
  await expect(page.getByText("Solo las de armas cuerpo a cuerpo (Tabla 15-9).")).toBeVisible();
  await expect(page.getByLabel("Defensora (+1)")).toBeVisible();
  await expect(page.getByLabel("Distante (+1)")).toHaveCount(0);
});

test("FE-08 flechas +1 de la biblioteca: lote de 50, cada una de gran calidad (D-29)", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WEAPON");
  await page.getByRole("searchbox", { name: "Buscar el arma, armadura o escudo" }).fill("Flecha");
  await page.getByRole("radio", { name: /^Flecha/ }).first().click();
  await expect(page.getByText(/Es munición: se calcula un lote de 50/)).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Vista previa" })).toContainText("2.302,5 po");
});

test("FE-09 reparar una varita de bola de fuego: la mitad del coste y del tiempo, sin fabricante (D-30)", async ({ page }) => {
  await page.goto("/herramientas/fabricacion");
  await page.getByLabel(/Reparar un objeto mágico/).check();
  await expect(page.getByRole("button", { name: /Fabricante/ })).toHaveCount(0);
  await next(page);
  await expect(page.getByText(/la reparación cuesta la mitad del coste de crearlo/)).toBeVisible();
  await page.getByLabel(/Tipo de objeto/).selectOption("WAND");
  await page.getByRole("searchbox", { name: "Buscar el conjuro" }).fill("Bola de fuego");
  await page.getByRole("radio", { name: /^Bola de fuego/ }).first().click();
  await expect(page.getByRole("complementary", { name: "Vista previa" })).toContainText("2.812,5 po");
  await next(page);
  await expect(page.getByLabel(/Trabajar con prisa/)).toHaveCount(0);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText("Componentes para repararlo")).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^6 días/ })).toContainText("48 h de trabajo");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

// FE-10..12: venenos y objetos malditos (Etapa 4). Ids de gm_test: araña Mediana 1984, Espada -2 maldita 2007,
// brazales de armadura +5 867.

test("FE-10 veneno de araña Mediana desde «Objeto mundano»: CD de Fortaleza 14, riesgo de exponerse y 6 semanas (R-VEN)", async ({ page }) => {
  await openWizard(page);
  await page.getByRole("searchbox", { name: "Buscar en la biblioteca" }).fill("araña Mediana");
  await page.getByRole("radio", { name: /^Veneno de araña Mediana/ }).first().click();
  const preview = page.getByRole("complementary", { name: "Vista previa" });
  await expect(preview).toContainText("150 po");
  await expect(preview).toContainText("50 po");
  await next(page);
  // Modo veneno: dosis y «uso de venenos»; sin gran calidad, material ni reparar.
  await expect(page.getByLabel(/^Dosis/)).toBeVisible();
  await expect(page.getByLabel(/uso de venenos/)).toBeVisible();
  await expect(page.getByLabel(/gran calidad/i)).toHaveCount(0);
  await expect(page.getByLabel(/Hacerlo de un material especial/)).toHaveCount(0);
  await expect(page.getByLabel(/Reparar en vez de fabricar/)).toHaveCount(0);
  await next(page);
  await page.getByLabel(/Bonificador de Artesanía \(alquimia\)/).fill("10");
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText("CD de Artesanía = CD de la salvación de Fortaleza del veneno: 14.")).toBeVisible();
  await expect(page.getByText("1 de 20 en cada prueba")).toBeVisible();
  await expect(page.getByRole("row", { name: /Objeto 150 po 14 20 \(éxito\) 6 semanas/ })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-11 maldición: intermitente dependiente con las tiradas del director, y un objeto de la Tabla 15-28 (R-MAL)", async ({ page }) => {
  await page.goto("/herramientas/fabricacion");
  await page.getByLabel(/^Objeto maldito/).check();
  await next(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WEAPON");
  await page.getByLabel(/Nivel de lanzador del objeto/).fill("9");
  await page.getByLabel(/Tirada en la Tabla 15-27/).fill("40");
  await page.getByRole("button", { name: "Tirar la maldición" }).click();
  await page.getByLabel(/^Dependiente/).check();
  await page.getByRole("button", { name: "Seguir" }).click();
  await expect(page.getByText("d% = 40")).toBeVisible();
  await expect(page.getByText("Dependiente: solo funciona en la situación que salió.")).toBeVisible();
  await expect(page.getByText("CD para quitar la maldición").locator("..")).toContainText("19");
  await expect(page.getByRole("link", { name: "Espada -2 maldita" })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);

  await page.getByRole("button", { name: "Tirar otra vez" }).click();
  await page.getByLabel(/Tirada en la Tabla 15-27/).fill("95");
  await page.getByLabel(/Segunda tirada/).fill("40");
  await page.getByRole("button", { name: "Tirar la maldición" }).click();
  await expect(page.getByText("d% = 95")).toBeVisible();
  await page.getByRole("listitem").getByRole("link", { name: "Espada -2 maldita" }).first().click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/objetos\/2007$/);
});

test("FE-12 Codex: el veneno con su bloque, el maldito con sus orígenes y los brazales con su variante maldita", async ({ page }) => {
  await page.goto("/biblioteca/pf1/objetos/1984");
  const poison = page.getByRole("region", { name: "Veneno" });
  await expect(poison).toContainText("Herida");
  await expect(poison).toContainText("14");
  await page.goto("/biblioteca/pf1/objetos/2007");
  const cursed = page.getByRole("region", { name: "Objeto maldito" });
  await expect(cursed).toContainText("cualquier arma mágica");
  await expect(cursed.getByRole("link", { name: "espada larga +2" })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
  await page.goto("/biblioteca/pf1/objetos/867");
  await expect(page.getByRole("region", { name: "Objetos malditos que podría dar su creación" })
    .getByRole("link", { name: "Brazales de indefensión" })).toBeVisible();
});

test("FE-13 espada larga de adamantita: una sola pieza con la CD del arma, efectos del material (EX-1, D-08)", async ({ page }) => {
  await openWizard(page);
  await page.getByRole("searchbox", { name: "Buscar en la biblioteca" }).fill("Espada larga");
  await page.getByRole("radio", { name: /^Espada larga · Marcial/ }).first().click();
  await next(page);
  await page.getByLabel(/Hacerlo de un material especial/).check();
  // Sin material no avanza.
  await next(page);
  await expect(page.getByText("Elegí un material.")).toBeVisible();
  await page.getByLabel(/^Material/).selectOption("ADAMANTINE");
  await next(page);
  await expect(page.getByText("Confirmá de qué está hecho el objeto: el material lo exige.")).toBeVisible();
  await page.getByLabel(/El objeto tiene partes de metal/).check();
  await expect(page.getByRole("complementary", { name: "Vista previa" })).toContainText("3.015 po");
  await next(page);
  await page.getByLabel(/Bonificador de Artesanía \(armas\)/).fill("10");
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Objeto de adamantita" })).toBeVisible();
  await expect(page.getByText("Dureza 20, 40 puntos de golpe por pulgada de grosor.")).toBeVisible();
  await expect(page.getByText("Incluye reglas no oficiales")).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-14 espada larga +1 de hierro frío: el primer bonificador cuesta 2.000 po más (EX-5, D-33)", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("WEAPON");
  await page.getByRole("searchbox", { name: "Buscar el arma, armadura o escudo" }).fill("Espada larga");
  await page.getByRole("radio", { name: /^Espada larga · Marcial/ }).first().click();
  await page.getByLabel(/^Material/).selectOption("COLD_IRON");
  await page.getByLabel(/El objeto tiene partes de metal/).check();
  const preview = page.getByRole("complementary", { name: "Vista previa" });
  await expect(preview).toContainText("4.330 po");
  await expect(preview).toContainText("2.000 po");
  await next(page);
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Objeto de hierro frío" })).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-22 diez frascos de ácido: el d20 lo tira el servidor y el resultado dice cuántos se terminan por semana", async ({ page }) => {
  await openWizard(page);
  await page.getByLabel("Lo cargo a mano").check();
  await page.getByLabel(/Tipo de objeto/).selectOption("acid");
  await page.getByLabel(/Precio \(po\)/).fill("10");
  await next(page);
  await page.getByLabel(/^Cantidad/).fill("10");
  await next(page);
  await page.getByLabel(/Bonificador de/).fill("10");
  await expect(page.getByLabel(/Mido el progreso en po/)).toBeVisible();
  await next(page);
  await page.getByRole("button", { name: "Tirar d20", exact: true }).click();
  await expect(page.getByText(/^Salió (\d+) \(tirado por el servidor\)\.$/)).toBeVisible();
  await expect(page.getByLabel("Resultado del d20")).toHaveValue(/^([1-9]|1\d|20)$/);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText(/^Por semana: se terminan \d+ de 10/)).toBeVisible();
  await expect(page.getByText(/El libro no explica cómo fabricar varios objetos a la vez/)).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-25 opciones según el objeto: el ácido no ofrece gran calidad ni reparar; las herramientas de artesano, sí, y el mithril se cobra por libra", async ({ page }) => {
  await openWizard(page);
  await page.getByLabel("Lo cargo a mano").check();
  await page.getByLabel(/Tipo de objeto/).selectOption("acid");
  await page.getByLabel(/Precio \(po\)/).fill("10");
  await next(page);
  await expect(page.getByRole("heading", { name: "Opciones", level: 2 })).toBeVisible();
  await expect(page.getByLabel(/gran calidad/i)).toHaveCount(0);
  await expect(page.getByLabel(/Hacerlo de un material especial/)).toHaveCount(0);
  await expect(page.getByLabel(/Reparar en vez de fabricar/)).toHaveCount(0);

  await openWizard(page);
  await page.getByRole("searchbox", { name: "Buscar en la biblioteca" }).fill("Herramientas de artesano");
  await page.getByRole("radio", { name: /^Herramientas de artesano · / }).first().click();
  await page.getByLabel(/Complejidad/).selectOption("typical");
  await next(page);
  await expect(page.getByText(/cuesta 50 po más/)).toBeVisible();
  await page.getByLabel(/De gran calidad/).check();
  const preview = page.getByRole("complementary", { name: "Vista previa" });
  await expect(preview).toContainText("55 po");
  await expect(page.getByLabel(/Reparar en vez de fabricar/)).toBeVisible();
  await page.getByLabel(/De gran calidad/).uncheck();
  await page.getByLabel(/Hacerlo de un material especial/).check();
  await page.getByLabel(/^Material/).selectOption("MITHRAL");
  const weight = page.getByLabel(/Cuánto material lleva/);
  await expect(weight).toHaveValue("5");
  await weight.fill("2");
  await page.getByLabel(/El objeto es principalmente de metal/).check();
  await expect(preview).toContainText("1.005 po");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-26 anillo con Ver lo invisible continuo de la biblioteca: el ⓘ explica el campo y el nivel sale del conjuro", async ({ page }) => {
  await openMagic(page);
  await page.getByLabel(/Tipo de objeto/).selectOption("RING");
  // El ⓘ del tipo de objeto se abre sin hover y se cierra con Escape.
  const info = page.locator("label", { hasText: /^Tipo de objeto/ }).locator("..").getByRole("button", { name: "Más información" });
  await info.click();
  await expect(page.getByText(/Elegí qué clase de objeto vas a crear/)).toBeVisible();
  const axeOpen = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axeOpen.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Elegí qué clase de objeto vas a crear/)).toBeHidden();
  await expect(info).toBeFocused();
  await page.getByLabel(/Nivel de lanzador del objeto/).fill("3");
  await page.getByLabel(/^Efecto 1/).selectOption("continuous");
  await expect(page.getByLabel("Buscar en la biblioteca")).toBeChecked();
  await expect(page.getByLabel(/Nivel de conjuro/)).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Buscar el conjuro" }).fill("Ver lo invisible");
  await page.getByRole("radio", { name: /^Ver lo invisible/ }).first().click();
  await page.getByLabel(/Duración del conjuro/).selectOption("TEN_MINUTES_PER_LEVEL");
  await expect(page.getByRole("complementary", { name: "Vista previa" })).toContainText("18.000 po");
  await next(page);
  await next(page);
  await page.getByRole("button", { name: "Calcular", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resultado", level: 2 })).toBeVisible();
  await expect(page.getByText(/Conjuro continuo: Ver lo invisible\): nivel 2 × NL 3 × 2\.000 po = 12\.000 po/)).toBeVisible();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("FE-27 lista para explorar con paginación: Alquimia muestra el ácido sin escribir, los escudos se filtran por tipo y elegir un veneno sigue al paso de opciones", async ({ page }) => {
  await openWizard(page);
  const groups = page.getByRole("list", { name: "Grupos de objetos" });
  await expect(groups.getByRole("button", { name: /^Todo/ })).toHaveAttribute("aria-pressed", "true");
  const results = page.getByRole("radiogroup", { name: "Resultados de la búsqueda" }).getByRole("radio");
  await expect(results.first()).toBeVisible();
  // Paginación en lugar de «Ver más»: la lista se reemplaza por la página siguiente.
  const pages = page.getByRole("navigation", { name: "Paginación" });
  await expect(pages).toContainText(/Página 1 de \d+/);
  const firstName = await results.first().textContent();
  await pages.getByRole("button", { name: "Página siguiente" }).click();
  await expect(pages).toContainText(/Página 2 de \d+/);
  await expect(results.first()).not.toHaveText(firstName ?? "");
  await expect(results).toHaveCount(20);

  await groups.getByRole("button", { name: /^Alquimia/ }).click();
  // Cambiar de grupo vuelve a la primera página; Alquimia entra en una sola.
  await expect(pages).toHaveCount(0);
  await expect(groups.getByRole("button", { name: /^Alquimia/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("radio", { name: /^Ácido · / })).toBeVisible();
  await expect(page.getByRole("radio", { name: /^Espada/ })).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axe.violations).toEqual([]);

  await groups.getByRole("button", { name: /^Armaduras y escudos/ }).click();
  await page.getByLabel("Tipo", { exact: true }).selectOption("shields");
  await expect(page.getByRole("radio", { name: / · Escudo/ }).first()).toBeVisible();
  await expect(page.getByRole("radio", { name: / · Armadura/ })).toHaveCount(0);

  await groups.getByRole("button", { name: /^Venenos/ }).click();
  await expect(page.getByLabel("Tipo", { exact: true })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Buscar en la biblioteca" }).fill("araña Mediana");
  await page.getByRole("radio", { name: /araña Mediana/ }).first().click();
  await expect(page.getByText(/^Elegido:/)).toContainText("araña Mediana");
  await next(page);
  await expect(page.getByRole("heading", { name: "Opciones", level: 2 })).toBeVisible();
  const axeEnd = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(axeEnd.violations).toEqual([]);
});
