import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/** Etapa 3 de la reforma: fichas de PJ y PNJ, atributos, notas y permisos por rol. */

const axe = async (page: Page) => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

async function newSession(browser: Browser, prefix: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const user = newUser(prefix);
  await register(page, user);
  return { context, page, user };
}

/** Director con campaña y un jugador ya unido. */
async function table(browser: Browser) {
  const dm = await newSession(browser, "dm4");
  await dm.page.goto("/campanas");
  await dm.page.getByRole("button", { name: "Nueva campaña" }).first().click();
  await dm.page.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill("Mesa de fichas");
  await dm.page.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(dm.page).toHaveURL(/\/campanas\/\d+$/);
  const id = Number(dm.page.url().split("/").pop());
  const code = await dm.page.evaluate(async (cid) => (await (await fetch(`/api/campaigns/${cid}`)).json()).joinCode as string, id);

  const pj = await newSession(browser, "pj4");
  await pj.page.goto("/campanas");
  await pj.page.getByRole("button", { name: "Unirme con código" }).first().click();
  await pj.page.getByRole("textbox", { name: "Código de invitación" }).fill(code);
  await pj.page.getByRole("dialog").getByRole("button", { name: "Unirme" }).click();
  await expect(pj.page).toHaveURL(new RegExp(`/campanas/${id}$`));
  return { dm, pj, id };
}

async function createCharacter(page: Page, fields: { name: string; hp: string; race?: string; level?: string }, owner?: string) {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Nombre" }).fill(fields.name);
  if (owner) await dialog.getByRole("combobox", { name: "Pertenece a" }).selectOption({ label: owner });
  if (fields.race) await dialog.getByRole("textbox", { name: "Raza" }).fill(fields.race);
  if (fields.level) await dialog.getByRole("spinbutton", { name: "Nivel" }).fill(fields.level);
  await dialog.getByRole("spinbutton", { name: /Puntos de golpe/ }).fill(fields.hp);
  await dialog.locator("#form-personaje").evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(dialog).toBeHidden();
}

test("RF3-01 los PNJ entran ocultos, el jugador crea su PJ y el director decide qué PNJ se ven", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);

  await dm.page.getByRole("button", { name: "Nuevo personaje" }).click();
  await createCharacter(dm.page, { name: "Espía de la corona", hp: "20", race: "Mediana" });
  const dmList = dm.page.getByRole("tabpanel");
  await expect(dmList.getByText("Oculto para los jugadores")).toBeVisible();

  // El jugador no elige dueño: el PJ es suyo.
  await pj.page.reload();
  await pj.page.getByRole("button", { name: "Crear mi personaje" }).click();
  await expect(pj.page.getByRole("dialog").getByRole("combobox", { name: "Pertenece a" })).toHaveCount(0);
  await createCharacter(pj.page, { name: "Ilsa", hp: "14", race: "Humana", level: "3" });
  await expect(pj.page.getByRole("link", { name: "Ilsa" })).toBeVisible();
  await expect(pj.page.getByText("Humana · nivel 3")).toBeVisible();
  await expect(pj.page.getByText("Espía de la corona")).toHaveCount(0);

  // Abrir el PNJ oculto por URL tampoco funciona.
  await dm.page.getByRole("link", { name: "Espía de la corona" }).click();
  await expect(dm.page).toHaveURL(new RegExp(`/campanas/${id}/personajes/\\d+$`));
  const npcUrl = new URL(dm.page.url()).pathname;
  await pj.page.goto(npcUrl);
  await expect(pj.page.getByRole("heading", { name: "No encontramos el personaje" })).toBeVisible();

  await dm.page.getByRole("button", { name: "Mostrar a los jugadores" }).click();
  await expect(dm.page.getByRole("button", { name: "Ocultar a los jugadores" })).toBeVisible();
  await pj.page.reload();
  await expect(pj.page.getByRole("heading", { level: 1, name: "Espía de la corona" })).toBeVisible();
  await expect(pj.page.getByRole("button", { name: "Editar ficha" })).toHaveCount(0);

  await dm.context.close();
  await pj.context.close();
});

test("RF3-02 atributos secretos y notas: cada uno lee solo lo que le corresponde; ficha sin violaciones de axe", async ({ browser }) => {
  const { dm, pj, id } = await table(browser);
  await pj.page.getByRole("button", { name: "Crear mi personaje" }).click();
  await createCharacter(pj.page, { name: "Brena", hp: "18" });
  await pj.page.getByRole("link", { name: "Brena" }).click();
  await expect(pj.page).toHaveURL(/\/personajes\/\d+$/);
  const sheetUrl = new URL(pj.page.url()).pathname;

  // El jugador suma un atributo público y una nota personal.
  await pj.page.getByRole("tab", { name: /Atributos/ }).click();
  await pj.page.getByRole("button", { name: "Agregar atributo" }).click();
  let dialog = pj.page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Nombre" }).fill("CA");
  await dialog.getByRole("combobox", { name: "Tipo" }).selectOption("NUMBER");
  await dialog.getByRole("textbox", { name: "Valor" }).fill("17");
  await expect(dialog.getByRole("checkbox", { name: /Solo para el director/ })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Agregar atributo" }).click();
  await expect(dialog).toBeHidden();

  await pj.page.getByRole("tab", { name: /Notas/ }).click();
  await pj.page.getByRole("button", { name: "Nueva nota" }).click();
  dialog = pj.page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Título" }).fill("Mi verdadero nombre");
  await dialog.getByRole("textbox", { name: "Contenido" }).fill("Soy la heredera");
  await expect(dialog.getByRole("combobox", { name: "Quién la lee" })).toHaveValue("PERSONAL");
  await dialog.getByRole("button", { name: "Guardar nota" }).click();
  await expect(pj.page.getByRole("article").filter({ hasText: "Mi verdadero nombre" })).toBeVisible();

  // El director agrega un secreto y una nota privada; no ve la nota personal.
  await dm.page.goto(sheetUrl);
  await dm.page.getByRole("tab", { name: /Atributos/ }).click();
  await expect(dm.page.getByText("17")).toBeVisible();
  await dm.page.getByRole("button", { name: "Agregar atributo" }).click();
  dialog = dm.page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Nombre" }).fill("Maldición");
  await dialog.getByRole("textbox", { name: "Valor" }).fill("Licantropía");
  await dialog.getByRole("checkbox", { name: /Solo para el director/ }).check();
  await dialog.getByRole("button", { name: "Agregar atributo" }).click();
  await expect(dm.page.getByText("Solo director")).toBeVisible();

  await dm.page.getByRole("tab", { name: /Notas/ }).click();
  await expect(dm.page.getByRole("heading", { name: "Sin notas" })).toBeVisible();
  await dm.page.getByRole("button", { name: "Nueva nota" }).click();
  dialog = dm.page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Título" }).fill("Plan del villano");
  await dialog.getByRole("textbox", { name: "Contenido" }).fill("La traiciona en el capítulo 3");
  await dialog.getByRole("button", { name: "Guardar nota" }).click();
  await expect(dm.page.getByRole("article").filter({ hasText: "Plan del villano" })).toBeVisible();
  expect(await axe(dm.page), "axe en la ficha (director, notas)").toEqual([]);

  // El jugador no recibe ni el secreto ni la nota del director (tampoco en la respuesta de la API).
  await pj.page.reload();
  await pj.page.getByRole("tab", { name: /Atributos/ }).click();
  await expect(pj.page.getByText("17")).toBeVisible();
  await expect(pj.page.getByText("Licantropía")).toHaveCount(0);
  const characterId = sheetUrl.split("/").pop();
  const raw = await (await pj.page.request.get(`/api/campaigns/${id}/characters/${characterId}`)).text();
  expect(raw).not.toContain("Licantropía");
  const notes = await (await pj.page.request.get(`/api/campaigns/${id}/characters/${characterId}/notes`)).text();
  expect(notes).not.toContain("villano");
  expect(notes).toContain("Mi verdadero nombre");
  await pj.page.getByRole("tab", { name: /Ficha/ }).click();
  expect(await axe(pj.page), "axe en la ficha (jugador)").toEqual([]);

  await dm.context.close();
  await pj.context.close();
});
