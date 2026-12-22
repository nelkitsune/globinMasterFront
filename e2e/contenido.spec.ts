import { expect, test } from "@playwright/test";
import { newUser, register } from "./helpers";

test("E-06 buscar una dote por su nombre en inglés con la interfaz en español", async ({ page }) => {
  await page.goto("/biblioteca/pf1/dotes");
  await page.getByLabel("Buscar en el Codex").fill("Power Attack");
  await expect(page.getByRole("link", { name: /Ataque poderoso/ }).first()).toBeVisible();
});

test("E-06 buscar un conjuro por su nombre en inglés", async ({ page }) => {
  await page.goto("/biblioteca/pf1/conjuros");
  await page.getByLabel("Buscar en el Codex").fill("Fireball");
  await expect(page.getByRole("link", { name: /Bola de fuego/ }).first()).toBeVisible();
});

test("E-06 filtrar reglas por categoría (en el servidor y en la URL)", async ({ page }) => {
  await page.goto("/biblioteca/pf1/reglas");
  await page.getByRole("checkbox", { name: /^Estados \(/ }).check();
  await expect(page).toHaveURL(/categoria=PF1_CONDITIONS/);
  await expect(page.getByRole("status").filter({ hasText: /^43 reglas/ })).toBeVisible();
  // La URL guarda la búsqueda: al recargar sigue filtrada.
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /^Estados \(/ })).toBeChecked();
  // Con un solo filtro activo se quita su chip ("Limpiar todo" aparece desde dos).
  await page.getByRole("button", { name: "Quitar Categoría: Estados" }).click();
  await expect(page).not.toHaveURL(/categoria=/);
});

test("E-06 alternar ES/EN en la ficha de un conjuro", async ({ page }) => {
  await page.goto("/biblioteca/pf1/conjuros/885");
  await expect(page.getByRole("heading", { level: 1, name: "Bola de fuego" })).toBeVisible();
  await page.getByRole("group", { name: "Leer en" }).getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fireball" })).toBeVisible();
  await page.getByRole("group", { name: "Leer en" }).getByRole("button", { name: "Español" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bola de fuego" })).toBeVisible();
});

test("E-05 el idioma de la interfaz persiste al recargar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("group", { name: "Idioma" }).first().getByRole("button", { name: "en" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("navigation", { name: "Main" }).first().getByRole("button", { name: /Library/ })).toBeVisible();
  await expect(page.locator("footer").getByRole("link", { name: "Spells" })).toBeVisible();
  await page.goto("/biblioteca/pf1/dotes");
  await page.getByLabel("Search the Codex").fill("Ataque poderoso");
  await expect(page.getByRole("link", { name: /Power Attack/ }).first()).toBeVisible();
});

test("E-05 el idioma del perfil se adopta al iniciar sesión en otro navegador", async ({ browser }) => {
  const user = newUser("lang");
  const c1 = await browser.newContext();
  const p1 = await c1.newPage();
  await register(p1, user);
  await p1.getByRole("group", { name: "Idioma" }).first().getByRole("button", { name: "en" }).click();
  await expect(p1.locator("html")).toHaveAttribute("lang", "en");
  await c1.close();

  const c2 = await browser.newContext();
  const p2 = await c2.newPage();
  await p2.goto("/login");
  await expect(p2.locator("html")).toHaveAttribute("lang", "es");
  await p2.getByLabel("Email").fill(user.email);
  await p2.getByRole("textbox", { name: "Contraseña", exact: true }).fill("Prueba1234!");
  await p2.locator("form").getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(p2.locator("html")).toHaveAttribute("lang", "en");
  await c2.close();
});

test("E-07 gestor de iniciativa: agregar, tirar, avanzar y derribar", async ({ page }) => {
  await page.goto("/herramientas/iniciativa");
  const add = async (name: string, qty?: number) => {
    await page.getByRole("button", { name: "Agregar al combate" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "Nombre" }).fill(name);
    await dialog.getByRole("spinbutton", { name: "Puntos de golpe" }).fill("10");
    if (qty) {
      await dialog.getByRole("combobox", { name: "Tipo" }).selectOption({ label: "Enemigo" });
      await dialog.getByRole("spinbutton", { name: "Cantidad" }).fill(String(qty));
    }
    await dialog.getByRole("button", { name: "Agregar" }).click();
    await expect(dialog).toHaveCount(0);
  };
  await add("Heroína");
  await add("Goblin", 2);
  await expect(page.getByText(/^Goblin 1$/)).toBeVisible();
  await expect(page.getByText(/^Goblin 2$/)).toBeVisible();

  await page.getByRole("button", { name: "Tirar iniciativa" }).first().click();
  await expect(page.locator('[title^="Tirada: "]')).toHaveCount(3);

  await page.getByRole("button", { name: "Marcar a Goblin 1 fuera de combate" }).click();
  await expect(page.getByRole("button", { name: "Volver a poner en combate a Goblin 1" })).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: /Siguiente/ }).first().click();
  await expect(page.getByText(/^2$/).first()).toBeVisible();

  await page.getByRole("button", { name: "Vaciar combate" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Vaciar combate" }).click();
  await expect(page.getByText("El combate está vacío")).toBeVisible();
});

test("E-08 regla casera bilingüe habilitada en la campaña la ve el jugador", async ({ browser }) => {
  test.setTimeout(120_000);
  const dm = newUser("hbdm");
  const pj = newUser("hbpj");
  const ruleName = `Crítico confirmado ${dm.username.slice(-5)}`;
  const ctxA = await browser.newContext();
  const a = await ctxA.newPage();
  await register(a, dm);

  await a.goto("/biblioteca/contenido-casero");
  await a.getByRole("button", { name: "Nueva regla" }).first().click();
  const form = a.getByRole("dialog");
  await form.getByRole("textbox", { name: "Nombre" }).fill(ruleName);
  await form.getByRole("textbox", { name: "Regla" }).fill("Un 20 natural siempre confirma.");
  await form.getByRole("tab", { name: /English/ }).click();
  await form.getByRole("textbox", { name: "Nombre" }).fill(`Confirmed crit ${dm.username.slice(-5)}`);
  await form.getByRole("textbox", { name: "Regla" }).fill("A natural 20 always confirms.");
  await form.getByRole("button", { name: "Crear regla" }).click();
  await expect(a.getByText(ruleName).first()).toBeVisible();

  await a.goto("/campanas");
  await a.getByRole("button", { name: "Nueva campaña" }).first().click();
  await a.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill(`Mesa ${dm.username.slice(-5)}`);
  await a.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(a).toHaveURL(/\/campanas\/\d+$/);
  const url = a.url();
  const code = (await a.getByText(/^GM-[A-Z0-9]+$/).first().textContent())!.trim();
  await a.getByRole("tab", { name: "Contenido casero" }).click();
  await a.getByRole("button", { name: "Habilitar regla" }).click();
  await a.getByRole("dialog").getByRole("listitem").filter({ hasText: ruleName }).getByRole("button", { name: "Habilitar" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
  await expect(a.getByRole("link", { name: ruleName })).toBeVisible();

  const ctxB = await browser.newContext();
  const b = await ctxB.newPage();
  await register(b, pj);
  await b.goto("/campanas");
  await b.getByRole("button", { name: "Unirme con código" }).first().click();
  await b.getByRole("textbox", { name: "Código de invitación" }).fill(code);
  await b.getByRole("dialog").getByRole("button", { name: "Unirme" }).click();
  await expect(b).toHaveURL(url);
  await b.getByRole("tab", { name: "Contenido casero" }).click();
  await b.getByRole("link", { name: new RegExp(ruleName) }).first().click();
  await expect(b.getByRole("heading", { level: 1, name: ruleName })).toBeVisible();
  await ctxA.close();
  await ctxB.close();
});

test("E-13 objeto casero duplicado de uno del libro, habilitado en la campaña, lo ve el jugador", async ({ browser }) => {
  test.setTimeout(120_000);
  const dm = newUser("itdm");
  const pj = newUser("itpj");
  const itemName = `Espada de ensayo ${dm.username.slice(-5)}`;
  const ctxA = await browser.newContext();
  const a = await ctxA.newPage();
  await register(a, dm);

  // Duplicar la espada larga del libro: el formulario llega con sus datos.
  await a.goto("/biblioteca/pf1/objetos/1421");
  await a.getByRole("link", { name: "Duplicar como objeto casero" }).click();
  const form = a.getByRole("dialog", { name: "Duplicar «Espada larga»" });
  await expect(form.getByRole("textbox", { name: "Nombre" })).toHaveValue("Espada larga");
  await expect(form.getByRole("textbox", { name: "Amenaza de crítico desde" })).toHaveValue("19");
  await form.getByRole("textbox", { name: "Nombre" }).fill(itemName);
  await form.getByRole("textbox", { name: "Daño (M)" }).fill("1d10");
  await form.getByRole("button", { name: "Crear objeto" }).click();
  await expect(a.getByRole("tab", { name: /Objetos/ })).toHaveAttribute("aria-selected", "true");
  await expect(a.getByRole("link", { name: itemName })).toBeVisible();

  await a.goto("/campanas");
  await a.getByRole("button", { name: "Nueva campaña" }).first().click();
  await a.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill(`Mesa ${dm.username.slice(-5)}`);
  await a.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(a).toHaveURL(/\/campanas\/\d+$/);
  const url = a.url();
  const code = (await a.getByText(/^GM-[A-Z0-9]+$/).first().textContent())!.trim();
  await a.getByRole("tab", { name: "Contenido casero" }).click();
  await a.getByRole("button", { name: "Habilitar objeto" }).click();
  await a.getByRole("dialog").getByRole("listitem").filter({ hasText: itemName }).getByRole("button", { name: "Habilitar" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
  await expect(a.getByRole("link", { name: itemName })).toBeVisible();

  const ctxB = await browser.newContext();
  const b = await ctxB.newPage();
  await register(b, pj);
  await b.goto("/campanas");
  await b.getByRole("button", { name: "Unirme con código" }).first().click();
  await b.getByRole("textbox", { name: "Código de invitación" }).fill(code);
  await b.getByRole("dialog").getByRole("button", { name: "Unirme" }).click();
  await expect(b).toHaveURL(url);
  await b.getByRole("tab", { name: "Contenido casero" }).click();
  await b.getByRole("link", { name: itemName }).click();
  await expect(b.getByRole("heading", { level: 1, name: itemName })).toBeVisible();
  await expect(b.getByText("1d6 (P) · 1d10 (M)")).toBeVisible();
  // El jugador lo ve, pero no lo puede editar.
  await expect(b.getByRole("button", { name: "Editar" })).toHaveCount(0);
  await ctxA.close();
  await ctxB.close();
});
