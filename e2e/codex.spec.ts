import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/**
 * CX-E01..30: Codex multisistema sobre la base gm_test (los ids no coinciden con goblinmaster).
 * Conteos de los ejemplos del diseño (docs/internos/codex/02-diseno.md), verificados contra la API.
 */

const results = (page: Page) => page.getByRole("status").filter({ hasText: /conjuros|dotes|reglas|conjuro|dote|regla/ });
const filters = (page: Page) => page.getByRole("complementary", { name: "Filtros" });

test("CX-E01 ejemplo 1: Mago 3, Evocación, en cualquiera de dos libros", async ({ page }) => {
  await page.goto("/biblioteca/pf1/conjuros?clase=WIZARD&escuela=EVOCATION&libros=PZO1110,PZO1115&nivelmin=3&nivelmax=3");
  await expect(results(page)).toHaveText(/^11 conjuros/);
  await expect(page.getByRole("link", { name: /Bola de fuego/ })).toBeVisible();
  // Ejemplo 2: el mismo filtro con "todos los libros" no da nada.
  await filters(page).getByRole("radio", { name: "Todos" }).first().check();
  await expect(page).toHaveURL(/modo=todos/);
  await expect(page.getByText("No hay resultados con estos filtros")).toBeVisible();
});

test("CX-E02 chips: se quita uno, y 'Limpiar todo' deja la lista sin filtros", async ({ page }) => {
  await page.goto("/biblioteca/pf1/conjuros?libros=PZO1117,PZO9226&modo=todos");
  await expect(results(page)).toHaveText(/^3 conjuros/);
  const chips = page.getByRole("group", { name: "Filtros activos" });
  // Un chip por libro y otro por el modo "Todos".
  await expect(chips.getByRole("button", { name: /^Quitar Libros: / })).toHaveCount(3);
  await chips.getByRole("button", { name: "Quitar Libros: Ultimate Magic" }).click();
  await expect(page).not.toHaveURL(/PZO1117/);
  // Con un solo libro el modo no cambia nada y su chip desaparece.
  await expect(chips.getByRole("button", { name: /^Quitar Libros: / })).toHaveCount(1);
  await page.goto("/biblioteca/pf1/conjuros?libros=PZO1117,PZO9226&modo=todos");
  await page.getByRole("button", { name: "Limpiar todo" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/conjuros$/);
});

test("CX-E03 la URL compartida reproduce la búsqueda y marca los valores inválidos", async ({ page }) => {
  await page.goto("/biblioteca/pf1/conjuros?clase=WIZARD,INVENTADA&nivelmin=3&nivelmax=3&escuela=EVOCATION&libros=PZO1110,PZO1115");
  await expect(filters(page).getByRole("checkbox", { name: /^Mago/ })).toBeChecked();
  await expect(page.getByText("Filtro no válido: INVENTADA")).toBeVisible();
  // El inválido no llega al backend (respondería 400): el resultado es el del ejemplo 1.
  await expect(results(page)).toHaveText(/^11 conjuros/);
});

test("CX-E04 cambiar de edición conserva solo el texto y muestra el aviso de sin contenido", async ({ page }) => {
  await page.goto("/biblioteca/pf1/conjuros?q=fuego&clase=WIZARD");
  await page.getByLabel("Sistema y edición").selectOption("dnd5-2024");
  await expect(page).toHaveURL(/\/biblioteca\/dnd5-2024\/conjuros\?q=fuego$/);
  await expect(page.getByRole("heading", { level: 1, name: /D&D 5\.ª edición \(2024\)/ })).toBeVisible();
  // Sin filtros, la edición vacía lo explica en lugar de "sin resultados".
  await page.getByRole("button", { name: "Quitar Texto: “fuego”" }).click();
  await expect(page.getByText(/Todavía no hay contenido oficial de/)).toBeVisible();
  // Cambiar de tipo en la misma edición conserva el texto.
  await page.goto("/biblioteca/pf1/conjuros?q=fuego&clase=WIZARD");
  await page.getByRole("navigation", { name: "Tipo de contenido" }).getByRole("link", { name: "Dotes" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/dotes\?q=fuego$/);
});

test("CX-E05 ficha de Flamígera: +1, nivel de lanzador y dos fuentes con página", async ({ page }) => {
  await page.goto("/biblioteca/pf1/reglas/105");
  await expect(page.getByRole("heading", { level: 1, name: "Flamígera" })).toBeVisible();
  await expect(page.getByText("+1", { exact: true })).toBeVisible();
  await page.locator("summary", { hasText: "(2 fuentes)" }).click(); // con más de una fuente va plegado
  await expect(page.getByText(/Ultimate Equipment \(PZO1123\) · pág\. 141/)).toBeVisible();
  await expect(page.getByText(/Core Rulebook \(PZO1110\) · pág\. 470/)).toBeVisible();
});

test("CX-E06 dote con alternativas: 'Cumplí uno de' con las dotes enlazadas", async ({ page }) => {
  await page.goto("/biblioteca/pf1/dotes/136");
  await expect(page.getByRole("heading", { level: 1, name: "Maestría con armas improvisadas" })).toBeVisible();
  const alt = page.getByText("Cumplí uno de:").locator("..");
  await expect(alt.getByRole("link")).toHaveCount(2);
  await alt.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/dotes\/\d+$/);
});

test("CX-E07 celular: los filtros van en un modal con el contador y 'Ver resultados'", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/biblioteca/pf1/conjuros?clase=WIZARD&escuela=EVOCATION");
  await page.getByRole("button", { name: "Filtros (2)" }).click();
  const dialog = page.getByRole("dialog", { name: "Filtros" });
  await expect(dialog.getByRole("checkbox", { name: /^Mago/ })).toBeChecked();
  await dialog.getByRole("button", { name: /^Ver resultados/ }).click();
  await expect(dialog).toBeHidden();
});

test("CX-E08 accesibilidad: lista con filtros y fichas sin violaciones de axe", async ({ page }) => {
  test.setTimeout(90_000);
  for (const path of ["/biblioteca/pf1/conjuros?clase=WIZARD&escuela=EVOCATION", "/biblioteca/pf1/reglas/105", "/biblioteca/pf1/dotes/136", "/biblioteca/dnd5-2024/conjuros"]) {
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    await page.waitForTimeout(400); // animaciones de entrada
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(result.violations, `${path}: ${result.violations.map((v) => v.id).join(", ")}`).toEqual([]);
  }
});

test("CX-E09 las rutas viejas de /biblioteca/pathfinder redirigen a pf1 con la query", async ({ request, page }) => {
  const res = await request.get("/biblioteca/pathfinder/conjuros/885?x=1", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toMatch(/\/biblioteca\/pf1\/conjuros\/885\?x=1$/);
  await page.goto("/biblioteca/pathfinder/reglas");
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/reglas$/);
});

test("CX-E10 campaña de D&D 5e: no ofrece contenido casero de PF1", async ({ page }) => {
  test.setTimeout(120_000);
  const dm = newUser("cx5e");
  const ruleName = `Regla PF1 ${dm.username.slice(-5)}`;
  await register(page, dm);
  await page.goto("/biblioteca/contenido-casero");
  await page.getByRole("button", { name: "Nueva regla" }).first().click();
  const form = page.getByRole("dialog");
  await form.getByRole("textbox", { name: "Nombre" }).fill(ruleName);
  await form.getByRole("textbox", { name: "Regla" }).fill("Texto de prueba.");
  await form.getByRole("button", { name: "Crear regla" }).click();
  await expect(page.getByText(ruleName).first()).toBeVisible();

  await page.goto("/campanas");
  await page.getByRole("button", { name: "Nueva campaña" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Nombre" }).fill(`Mesa 5e ${dm.username.slice(-5)}`);
  await dialog.getByRole("combobox", { name: "Edición" }).selectOption("DND5E_2024");
  await dialog.getByRole("button", { name: "Crear campaña" }).click();
  await expect(page).toHaveURL(/\/campanas\/\d+$/);
  await page.getByRole("tab", { name: "Contenido casero" }).click();
  await page.getByRole("button", { name: "Habilitar regla" }).click();
  await expect(page.getByRole("dialog").getByText("Todavía no creaste contenido de este tipo")).toBeVisible();
  await expect(page.getByRole("dialog").getByText(ruleName)).toHaveCount(0);
});

test("CX-E11 contenido solo en inglés: aviso, Español bloqueado y distintivo EN en la lista", async ({ page }) => {
  // Controlled Fireball (2379 en gm_test) no tiene traducción oficial al español: se importa solo en inglés.
  await page.goto("/biblioteca/pf1/conjuros/2379");
  await expect(page.getByRole("heading", { level: 1, name: "Controlled Fireball" })).toBeVisible();
  await expect(page.getByText("Este contenido todavía no tiene traducción al español: se muestra en inglés.")).toBeVisible();
  const group = page.getByRole("group", { name: "Leer en" });
  await expect(group.getByRole("button", { name: "Español" })).toBeDisabled();
  await expect(group.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  // Una bilingüe sigue cambiando de idioma.
  await page.goto("/biblioteca/pf1/conjuros/885");
  await expect(page.getByText(/todavía no tiene traducción/)).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Leer en" }).getByRole("button", { name: "Español" })).toBeEnabled();
  // En la lista, la tarjeta lo marca.
  await page.goto("/biblioteca/pf1/conjuros?q=controlled fireball");
  const card = page.getByRole("link", { name: /Controlled Fireball/ });
  await expect(card.getByText("EN", { exact: true })).toBeVisible();
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
});

// ---------------------------------------------------------------- PF1 completo (objetos, clases, razas, tablas)

const axe = async (page: Page) => {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
};

test("CX-E12 objetos: filtro por categoría y ficha de arma con daño y crítico", async ({ page }) => {
  await page.goto("/biblioteca/pf1/objetos?categoria=WEAPON");
  await expect(page.getByRole("status").filter({ hasText: /objetos/ })).toHaveText(/^565 objetos/);
  await expect(page.getByRole("group", { name: "Filtros activos" }).getByRole("button", { name: "Quitar Categoría: Arma" })).toBeVisible();
  await axe(page);
  // El nombre en inglés también se busca; en español el objeto se llama como en el libro básico.
  await page.goto("/biblioteca/pf1/objetos?q=longsword&categoria=WEAPON");
  await page.getByRole("link", { name: /^Espada larga/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Espada larga" })).toBeVisible();
  await expect(page.getByText("1d6 (P) · 1d8 (M)")).toBeVisible();
  await expect(page.getByText("19–20/×2")).toBeVisible();
  await axe(page);
});

test("CX-E13 clase: progresión por nivel y aptitudes enlazadas en las dos direcciones", async ({ page }) => {
  await page.goto("/biblioteca/pf1/clases?q=mago");
  await page.getByRole("link", { name: /^Mago Wizard/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Mago" })).toBeVisible();
  const table = page.getByRole("table");
  await expect(table.getByRole("row", { name: /^20 / })).toContainText("+10/+5");
  await axe(page);
  await table.getByRole("link", { name: "Escuela arcana" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Escuela arcana" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mago" })).toBeVisible();
  await expect(page.getByText("(nivel 1)")).toBeVisible();
});

test("CX-E17 clases: el plebeyo y las demás de PNJ van en su sección; competencias y habilidades del libro", async ({ page }) => {
  await page.goto("/biblioteca/pf1/clases?q=plebeyo");
  await expect(page.getByRole("tab", { name: /De personaje/, selected: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Plebeyo/ })).toHaveCount(0);
  await page.getByRole("tab", { name: /De PNJ/ }).click();
  await expect(page).toHaveURL(/seccion=pnj/);
  await expect(page.getByRole("link", { name: /^Plebeyo/ })).toBeVisible();
  await axe(page);

  await page.goto("/biblioteca/pf1/clases?q=mago");
  await page.getByRole("link", { name: /^Mago Wizard/ }).first().click();
  // También figura en la descripción: se busca en la lista de habilidades de clase.
  await expect(page.locator("p.text-sm").filter({ hasText: /Lingüística/ })).toContainText("Saber (todos)");
  await expect(page.getByText(/Habilidades de trasfondo \(regla opcional de Pathfinder Unchained\): Arte, Sabiduría popular/)).toBeVisible();
  await expect(page.getByText(/Ballesta ligera, Ballesta pesada, Bastón, Clava, Daga/)).toBeVisible();
});

test("CX-E18 tabla por nivel del libro: Especial enlazada, conjuros con +1 de dominio y columnas del monje", async ({ page }) => {
  await page.goto("/biblioteca/pf1/clases?q=cl%C3%A9rigo");
  await page.getByRole("link", { name: /^Clérigo Cleric/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Clérigo" })).toBeVisible();
  const table = page.getByRole("table").first();
  const third = table.getByRole("row", { name: /^3 / });
  await expect(third.getByRole("link", { name: "Canalizar energía 2d6" })).toBeVisible();
  await expect(third).toContainText("2+1");
  await expect(page.getByText("A un paso como máximo del de su dios")).toBeVisible();
  await expect(page.getByText(/Además de los de su raza, puede elegir: Abisal, Celestial, Infernal/)).toBeVisible();
  await axe(page);

  await page.goto("/biblioteca/pf1/clases?q=monje");
  await page.getByRole("link", { name: /^Monje Monk/ }).first().click();
  await expect(page.getByRole("columnheader", { name: "Ráfaga de golpes" })).toBeVisible();
  await expect(page.getByRole("table").first().getByRole("row", { name: /^3 / })).toContainText("+10 pies (3 m)");
});

test("CX-E19 ficha completa del mago: rasgos en el orden del libro, familiares, escuelas y lista de conjuros", async ({ page }) => {
  await page.goto("/biblioteca/pf1/clases?q=mago");
  await page.getByRole("link", { name: /^Mago Wizard/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Mago" })).toBeVisible();
  // Rasgos en el orden del libro (pág. 68): vínculo arcano, escuela arcana, trucos, inscribir pergamino…
  const traits = page.getByRole("region", { name: "Rasgos de clase" }).getByRole("heading", { level: 3 });
  await expect(traits.nth(1)).toContainText("Vínculo arcano");
  await expect(traits.nth(2)).toContainText("Escuela arcana");
  await expect(traits.nth(3)).toContainText("Trucos");
  await expect(page.getByRole("table", { name: "Familiares y aptitud que conceden al amo" })
    .getByRole("row", { name: /^Murciélago/ })).toContainText("Volar");
  const options = page.getByRole("region", { name: "Opciones de clase" });
  await expect(options.getByRole("heading", { name: "Escuelas arcanas" })).toBeVisible();
  await options.getByText("Escuela de evocación", { exact: false }).first().click();
  await expect(options.getByRole("link", { name: "Proyectil de fuerza" })).toBeVisible();
  await axe(page);
  await page.getByRole("link", { name: "Ver los conjuros de Mago" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/conjuros\?clase=WIZARD/);
});

test("CX-E20 clases de prestigio del libro básico: solo en español, 10 niveles, requisitos y secretos", async ({ page }) => {
  await page.goto("/biblioteca/pf1/clases?seccion=prestigio");
  await expect(page.getByRole("link", { name: /^Arquero arcano/ })).toBeVisible();
  await page.getByRole("link", { name: /^Teúrgo místico/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Teúrgo místico" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Leer en" }).getByRole("button", { name: "English" })).toBeDisabled();
  await expect(page.getByRole("region", { name: "Requisitos" })).toContainText("Saber (arcano) 3 rangos");
  // Tabla 11-10 (pág. 392): 10 niveles, salvaciones de prestigio y la columna de conjuros como texto.
  const table = page.getByRole("table", { name: "Progresión" });
  await expect(table.getByRole("row")).toHaveCount(11);
  const last = table.getByRole("row").last();
  await expect(last.getByRole("cell").nth(0)).toHaveText("+5");
  await expect(last.getByRole("cell").nth(1)).toHaveText("+3");
  await expect(last).toContainText("Síntesis de conjuros");
  await expect(table.getByRole("row").nth(1)).toContainText("+1/+1 nivel de una clase lanzadora de conjuros arcanos y divinos existente");
  await axe(page);
  await page.goto("/biblioteca/pf1/clases/78");
  await expect(page.getByRole("heading", { level: 1, name: "Maestro del saber" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Secretos del maestro del saber" })
    .getByRole("row", { name: /Salud secreta/ })).toContainText("Dote adicional Dureza");
  await axe(page);
});

test("CX-E14 raza: modificadores de característica en orden", async ({ page }) => {
  await page.goto("/biblioteca/pf1/razas?q=enano");
  await expect(page.getByText("Mediano · Humanoide · +2 Con, +2 Sab, −2 Car")).toBeVisible();
  await axe(page);
});

test("CX-E15 tabla solo en inglés: resultados que remiten a otra tabla, Español bloqueado", async ({ page }) => {
  await page.goto("/biblioteca/pf1/tablas?q=%2B1 ammunition special");
  await page.getByRole("link", { name: /\+1 Ammunition Special Abilities/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "+1 Ammunition Special Abilities" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Leer en" }).getByRole("button", { name: "Español" })).toBeDisabled();
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(16); // encabezado + 15 resultados
  await axe(page);
  await page.getByRole("table").getByRole("link", { name: "Bane Subtypes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bane Subtypes" })).toBeVisible();
});

test("CX-E16 los tipos de PF1 completo no existen en otra edición", async ({ page }) => {
  const res = await page.goto("/biblioteca/dnd5-2014/clases");
  expect(res?.status()).toBe(404);
  await page.goto("/biblioteca/dnd5-2014/conjuros");
  const tabs = page.getByRole("navigation", { name: "Tipo de contenido" });
  await expect(tabs.getByRole("link", { name: "Conjuros" })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Clases" })).toHaveCount(0);
});

// ---------------------------------------------------------------- habilidades del libro básico (V76)
// En gm_test: Trepar 24 (su página de reglas vieja, 123), Saber 19, el bardo es la clase 8.

test("CX-E21 habilidades: lista con los datos de la tabla 4-3, filtros por característica y por clase", async ({ page }) => {
  await page.goto("/biblioteca/pf1/habilidades");
  await expect(page.getByRole("status").filter({ hasText: /habilidades/ })).toHaveText(/^28 habilidades/);
  await expect(page.getByRole("link", { name: /^Trepar Climb Fue/ })).toContainText("Fuerza · Se puede usar sin entrenar · Penalizador de armadura");
  await axe(page);
  await page.goto("/biblioteca/pf1/habilidades?caracteristica=DEX&entrenada=si");
  await expect(page.getByRole("status").filter({ hasText: /habilidades/ })).toHaveText(/^2 habilidades/);
  await expect(page.getByRole("link", { name: /^Inutilizar mecanismo/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Juego de manos/ })).toBeVisible();
  // Saber cuenta para el bardo aunque la clase tenga "todas las especialidades".
  await page.goto("/biblioteca/pf1/habilidades?clase=8");
  await expect(page.getByRole("link", { name: /^Saber Knowledge/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Nadar/ })).toHaveCount(0);
});

test("CX-E22 ficha de habilidad: texto del libro con sus tablas, datos de la tabla 4-3 y clases", async ({ page }) => {
  await page.goto("/biblioteca/pf1/habilidades/24");
  await expect(page.getByRole("heading", { level: 1, name: "Trepar" })).toBeVisible();
  await expect(page.getByText("Característica clave")).toBeVisible();
  await expect(page.getByRole("table").first()).toContainText("Un saliente o un techo que sólo tenga asideros.");
  await expect(page.getByText("Texto: Reglas básicas pág. 106")).toBeVisible();
  await expect(page.getByRole("region", { name: "Habilidad de clase de" }).getByRole("link", { name: "Bardo" })).toBeVisible();
  await axe(page);
  // Saber: la tabla 4-6 completa.
  await page.goto("/biblioteca/pf1/habilidades/19");
  await expect(page.getByRole("table", { name: "Tabla 4-6: CD de las pruebas de Saber" }).getByRole("row")).toHaveCount(36);
  await axe(page);
});

test("CX-E23 introducción del capítulo: tablas 4-1 a 4-3, accesible desde la lista y en celular", async ({ page }) => {
  await page.goto("/biblioteca/pf1/habilidades");
  await page.getByRole("link", { name: "Leer la introducción" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Habilidades" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Elegir 10 y elegir 20" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Tabla 4-3: resumen de las habilidades" }).getByRole("row")).toHaveCount(36);
  await axe(page);
  // En celular la tabla 4-3 se desplaza: su contenedor se puede enfocar con el teclado.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("region", { name: "Tabla 4-3: resumen de las habilidades" })).toHaveAttribute("tabindex", "0");
  await axe(page);
  const res = await page.goto("/biblioteca/dnd5-2014/habilidades/introduccion");
  expect(res?.status()).toBe(404);
});

test("CX-E24 la página de reglas vieja lleva a la habilidad y la clase enlaza sus habilidades", async ({ page }) => {
  await page.goto("/biblioteca/pf1/reglas/123");
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/habilidades\/24$/);
  await expect(page.getByRole("heading", { level: 1, name: "Trepar" })).toBeVisible();
  await page.goto("/biblioteca/pf1/clases/8");
  await page.locator("p.text-sm").filter({ hasText: /Lingüística/ }).getByRole("link", { name: "Saber (todos)" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/habilidades\/19$/);
  await expect(page.getByRole("heading", { level: 1, name: "Saber" })).toBeVisible();
});

test("CX-E25 el experto elige 10 habilidades cualesquiera y enlaza la lista de habilidades", async ({ page }) => {
  await page.goto("/biblioteca/pf1/clases/15");
  const skills = page.getByRole("region", { name: "Habilidades de clase" });
  await expect(skills).toContainText("Elige 10 habilidades cualesquiera como habilidades de clase.");
  await skills.getByRole("link", { name: "Ver las habilidades" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/habilidades$/);
});

test("CX-E26 introducción de dotes: Tabla 5-1 con cada fila enlazada a su dote y la sangría del libro", async ({ page }) => {
  await page.goto("/biblioteca/pf1/dotes");
  await page.getByRole("link", { name: "Leer la introducción" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/dotes\/introduccion$/);
  await expect(page.getByRole("heading", { level: 1, name: "Dotes" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "TIPOS DE DOTE" })).toBeVisible();
  const t51 = page.getByRole("table", { name: "Tabla 5-1: Dotes" });
  await expect(t51.getByRole("row")).toHaveCount(160);
  await expect(page.getByRole("columnheader", { name: "Dotes metamágicas" })).toBeVisible();
  // Hendedura sale de Ataque poderoso, y Gran hendedura de Hendedura: van sangradas.
  await expect(t51.getByRole("rowheader", { name: /Gran hendedura/ }).locator("span").first()).toHaveClass(/pl-8/);
  await axe(page);
  await t51.getByRole("link", { name: "Hendedura*", exact: true }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/dotes\/26$/);
  await expect(page.getByRole("heading", { level: 1, name: /^Hendedura/ })).toBeVisible();
  const res = await page.goto("/biblioteca/pf2r/dotes/introduccion");
  expect(res?.status()).toBe(404);
});

test("CX-E27 ficha de dote del libro: texto de Devir y sus tablas dentro del beneficio", async ({ page }) => {
  await page.goto("/biblioteca/pf1/dotes/141");
  await expect(page.getByRole("heading", { level: 1, name: /^Liderazgo/ })).toBeVisible();
  const t52 = page.getByRole("table", { name: "Tabla 5-2: Liderazgo" });
  await expect(t52.getByRole("columnheader", { name: "Número de seguidores/nivel" })).toBeVisible();
  await expect(t52.getByRole("row")).toHaveCount(27);
  await expect(page.getByRole("table")).toHaveCount(4);
  await expect(page.getByText("Truco de combate")).toHaveCount(0);
  await axe(page);
  await page.goto("/biblioteca/pf1/dotes/115");
  await expect(page.getByRole("heading", { level: 1, name: /^Familiar mejorado/ })).toBeVisible();
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(11);
  await axe(page);
});

test("CX-E28 introducción de equipo: apartados, tablas 6-4 a 6-9 y cada fila enlazada a su objeto", async ({ page }) => {
  await page.goto("/biblioteca/pf1/objetos");
  await page.getByRole("link", { name: "Leer la introducción" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/objetos\/introduccion$/);
  await expect(page.getByRole("heading", { level: 1, name: "Equipo" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Armas" })).toBeVisible();
  const t69 = page.getByRole("table", { name: "Tabla 6-9: bienes y servicios" });
  await expect(t69.getByRole("columnheader", { name: "Monturas y equipo afín" })).toBeVisible();
  // Bardas: un apartado sin objeto y una fila por tamaño, cada una con el suyo.
  await expect(t69.getByRole("rowheader", { name: "Bardas", exact: true }).getByRole("link")).toHaveCount(0);
  await expect(t69.getByRole("link", { name: "Criatura Grande" })).toHaveAttribute("href", "/biblioteca/pf1/objetos/1939");
  // La tabla del mithril va dentro de su descripción, entre los párrafos.
  await expect(page.getByText("Mithril:", { exact: true })).toBeVisible();
  await axe(page);
  await t69.getByRole("link", { name: "Remo", exact: true }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pf1\/objetos\/1943$/);
  await expect(page.getByRole("heading", { level: 1, name: "Remo" })).toBeVisible();
  const res = await page.goto("/biblioteca/pf2r/objetos/introduccion");
  expect(res?.status()).toBe(404);
});

test("CX-E29 ficha de objeto del libro: tabla dentro de la descripción y botón para duplicarlo", async ({ page }) => {
  await page.goto("/biblioteca/pf1/objetos/1938");
  await expect(page.getByRole("heading", { level: 1, name: "Bardas (criatura Mediana)" })).toBeVisible();
  const table = page.getByRole("table");
  await expect(table.getByRole("columnheader", { name: "Velocidad base" })).toBeVisible();
  await expect(table.getByRole("rowheader", { name: "Pesada" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Duplicar como objeto casero" })).toBeVisible();
  await axe(page);
});
