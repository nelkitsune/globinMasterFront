import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { newUser, register } from "./helpers";

test("E-09 navegación y formulario de campaña en el celular @mobile", async ({ page, isMobile }) => {
  test.skip(!isMobile, "solo en el proyecto mobile");
  await register(page, newUser("mob"));
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.locator("#menu-movil").getByRole("link", { name: "Mis campañas", exact: true }).click();
  await expect(page).toHaveURL(/\/campanas$/);
  await page.getByRole("button", { name: "Nueva campaña" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("textbox", { name: "Nombre" })).toBeVisible();
  const box = await dialog.boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.width).toBeLessThanOrEqual(viewport.width);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "sin desborde horizontal").toBeLessThanOrEqual(0);
});

const PUBLIC_PAGES = ["/", "/biblioteca", "/biblioteca/pathfinder", "/biblioteca/pathfinder/conjuros", "/biblioteca/pathfinder/conjuros/885", "/biblioteca/pathfinder/dotes", "/biblioteca/pathfinder/reglas", "/biblioteca/dnd", "/herramientas", "/herramientas/iniciativa", "/herramientas/tiradas", "/login", "/register", "/legal", "/legal/privacidad", "/legal/propiedad-intelectual", "/legal/licencias", "/acerca"];
// "/" con sesión es el dashboard.
const PRIVATE_PAGES = ["/", "/campanas", "/perfil", "/biblioteca/contenido-casero"];

/** E-10: axe con las reglas de WCAG 2.0, 2.1 y 2.2 en los niveles A y AA. */
test("E-10 accesibilidad (axe, WCAG 2.2 AA)", async ({ page }, testInfo) => {
  // F2 (contraste) y F8 (etiqueta del avatar) corregidos: el test ya no se espera fallido.
  test.setTimeout(180_000);
  const report: Record<string, { id: string; impact: string | null | undefined; nodes: string[]; help: string }[]> = {};
  const analyze = async (key: string) => {
    // Con una animación en curso (entrada del modal o de un aviso) axe mide colores a medio
    // mezclar y reporta contraste falso: se espera a que terminen.
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    report[key] = result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      // Selector y motivo de cada nodo, para poder ubicarlo sin abrir el reporte HTML.
      nodes: v.nodes.map((n) => `${n.target.join(" ")} — ${(n.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 200)}`),
      help: v.help,
    }));
  };
  const scan = async (path: string) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await analyze(path);
  };
  for (const path of PUBLIC_PAGES) await scan(path);
  await register(page, newUser("a11y"));
  for (const path of PRIVATE_PAGES) await scan(path);

  // Un modal abierto (formulario de campaña) y el detalle de una campaña con sus pestañas.
  await page.goto("/campanas");
  await page.getByRole("button", { name: "Nueva campaña" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await analyze("/campanas (modal abierto)");
  await page.getByRole("dialog").getByRole("textbox", { name: "Nombre" }).fill("Mesa axe");
  await page.getByRole("dialog").getByRole("button", { name: "Crear campaña" }).click();
  await expect(page).toHaveURL(/\/campanas\/\d+$/);
  await page.waitForLoadState("networkidle");
  await analyze("/campanas/[id]");

  await testInfo.attach("axe.json", { body: JSON.stringify(report, null, 2), contentType: "application/json" });
  console.log("AXE " + JSON.stringify(report));
  const total = Object.values(report).flat();
  expect(total, "violaciones de axe").toEqual([]);
});
