import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { newUser, register } from "./helpers";

/**
 * Imágenes propias (servicio de imágenes): subida desde las tres pantallas,
 * entrega por /media, URL firmada de personajes y errores. Usa el servicio de imágenes de los
 * E2E (playwright.config.ts).
 */

const axe = async (page: Page) => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

/** PNG real generado en el navegador (un círculo sobre un fondo), del tamaño pedido. */
async function makePng(page: Page, width: number, height: number): Promise<Buffer> {
  const dataUrl = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#285aa0";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e6b428";
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 3, 0, Math.PI * 2);
      ctx.fill();
      return canvas.toDataURL("image/png");
    },
    [width, height],
  );
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

const png = async (page: Page, width = 800, height = 600) => ({
  name: "imagen.png",
  mimeType: "image/png",
  buffer: await makePng(page, width, height),
});

/** Espera a que la imagen termine de cargar (y no haya caído en el reemplazo). */
async function expectLoaded(img: Locator) {
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
}

async function newSession(browser: Browser, prefix: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const user = newUser(prefix);
  await register(page, user);
  return { context, page, user };
}

test("IE-01 foto de perfil: se sube, se ve en el perfil y en la barra, y sigue después de recargar", async ({ page }) => {
  await register(page, newUser("img1"));
  await page.goto("/perfil");
  await page.getByLabel("Cambiar foto").setInputFiles(await png(page, 1600, 1200));
  await expect(page.getByText("Foto de perfil actualizada.")).toBeVisible();

  const profileImg = page.locator("main img[src*='/media/users/']");
  await expectLoaded(profileImg);
  // 128 px (256 en pantallas 2x): alcanza la variante chica.
  await expect(profileImg).toHaveAttribute("src", /\/media\/users\/[0-9a-f-]{36}\/thumb$/);
  const src = (await profileImg.getAttribute("src"))!;
  const res = await page.request.get(src);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/webp");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");

  await page.reload();
  await expectLoaded(page.locator("main img[src*='/media/users/']"));
  await expectLoaded(page.locator("header img[src*='/media/users/']"));
  expect(await axe(page)).toEqual([]);
});

test("IE-02 portada: se elige al crear la campaña y se ve en la cabecera y en la tarjeta", async ({ page }) => {
  await register(page, newUser("img2"));
  await page.goto("/campanas");
  await page.getByRole("button", { name: "Nueva campaña" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Nombre" }).fill("Mesa con portada");
  await dialog.getByLabel("Portada").setInputFiles(await png(page, 2400, 1000));
  await expect(dialog.locator("img[src^='blob:']")).toBeVisible(); // vista previa local
  await dialog.getByRole("button", { name: "Crear campaña" }).click();
  await expect(page).toHaveURL(/\/campanas\/\d+$/);

  await expectLoaded(page.locator("header img[src*='/media/campaigns/']").first());
  await page.goto("/campanas");
  await expectLoaded(page.locator("article img[src*='/media/campaigns/']").first());
});

test("IE-03 imagen de un PNJ oculto: URL firmada para el director, nada para el jugador", async ({ browser }) => {
  const dm = await newSession(browser, "img3dm");
  await dm.page.goto("/campanas");
  await dm.page.getByRole("button", { name: "Nueva campaña" }).first().click();
  await dm.page.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill("Mesa secreta");
  await dm.page.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(dm.page).toHaveURL(/\/campanas\/\d+$/);
  const id = Number(dm.page.url().split("/").pop());
  const code = await dm.page.evaluate(async (cid) => (await (await fetch(`/api/campaigns/${cid}`)).json()).joinCode as string, id);

  const pj = await newSession(browser, "img3pj");
  await pj.page.goto("/campanas");
  await pj.page.getByRole("button", { name: "Unirme con código" }).first().click();
  await pj.page.getByRole("textbox", { name: "Código de invitación" }).fill(code);
  await pj.page.getByRole("dialog").getByRole("button", { name: "Unirme" }).click();
  await expect(pj.page).toHaveURL(new RegExp(`/campanas/${id}$`));

  // El director crea el PNJ (nace oculto) y le sube una imagen desde la ficha.
  await dm.page.reload();
  await dm.page.getByRole("button", { name: "Nuevo personaje" }).click();
  const form = dm.page.getByRole("dialog");
  await form.getByRole("textbox", { name: "Nombre" }).fill("Contrabandista");
  await form.getByRole("spinbutton", { name: /Puntos de golpe/ }).fill("12");
  await form.locator("#form-personaje").evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(form).toBeHidden();
  await dm.page.getByRole("link", { name: "Contrabandista" }).click();
  await dm.page.getByLabel("Imagen del personaje").setInputFiles(await png(dm.page));
  await expect(dm.page.getByText("Imagen actualizada.")).toBeVisible();

  const img = dm.page.locator("main img[src*='/media/characters/']");
  await expectLoaded(img);
  const signed = (await img.getAttribute("src"))!;
  expect(signed).toMatch(/\/media\/characters\/[0-9a-f-]{36}\/thumb\?exp=\d+&kid=e2e&sig=[A-Za-z0-9_-]{43}$/);
  const uuid = /characters\/([0-9a-f-]{36})\//.exec(signed)![1];

  // Sin la firma, nadie la obtiene; con la firma alterada, tampoco.
  const unsigned = new URL(signed, dm.page.url());
  unsigned.search = "";
  expect((await pj.page.request.get(unsigned.toString())).status()).toBe(404);
  expect((await pj.page.request.get(signed.replace(/sig=.{4}/, "sig=AAAA"))).status()).toBe(404);

  // El jugador no recibe nada que la mencione: ni en la API ni en la página.
  const list = await pj.page.evaluate(async (cid) => (await fetch(`/api/campaigns/${cid}/characters`)).text(), id);
  expect(list).not.toContain(uuid);
  await pj.page.reload();
  expect(await pj.page.content()).not.toContain(uuid);

  // Cuando el director lo muestra, el jugador sí la ve (con su propia URL firmada).
  await dm.page.getByRole("button", { name: "Mostrar a los jugadores" }).click();
  await expect(dm.page.getByRole("button", { name: "Ocultar a los jugadores" })).toBeVisible();
  await pj.page.reload();
  await expectLoaded(pj.page.locator(`img[src*='${uuid}']`).first());

  await dm.context.close();
  await pj.context.close();
});

test("IE-04 archivos rechazados: mensaje claro y no queda ninguna imagen", async ({ page }) => {
  await register(page, newUser("img4"));
  await page.goto("/perfil");
  const input = page.getByLabel("Cambiar foto");

  // Un SVG con extensión .png: lo frena el backend por su contenido.
  await input.setInputFiles({ name: "truco.png", mimeType: "image/png", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>") });
  await expect(page.getByText("Formato no permitido. Usá JPEG, PNG o WEBP")).toBeVisible();

  // Una imagen de 8 × 8: la rechaza el servicio de imágenes por sus dimensiones.
  await input.setInputFiles(await png(page, 8, 8));
  await expect(page.getByText(/entre 16 y 8000 px/)).toBeVisible();
  await expect(page.locator("main img[src*='/media/users/']")).toHaveCount(0);

  // Un SVG declarado como SVG ni sale del navegador.
  let sent = false;
  page.on("request", (r) => {
    if (r.url().includes("/api/users/me/avatar")) sent = true;
  });
  await input.setInputFiles({ name: "dibujo.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg/>") });
  await expect(page.getByText("Usá una imagen JPG, PNG o WebP.")).toBeVisible();
  expect(sent).toBe(false);
});
