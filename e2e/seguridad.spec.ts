import { expect, test } from "@playwright/test";
import { newUser, register } from "./helpers";

/**
 * SH-07: la CSP no rompe la aplicación. Recorre las páginas principales con sesión y falla si
 * el navegador informa alguna violación de CSP o si queda algún <script> sin el nonce.
 */
test("SH-07 la CSP no bloquea nada en las páginas principales", async ({ page }) => {
  test.setTimeout(90_000);
  const violations: string[] = [];
  page.on("console", (msg) => {
    if (/Content Security Policy|Refused to (load|execute|apply|connect)/i.test(msg.text())) violations.push(msg.text());
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`Refused to load (CSP) ${e.violatedDirective} ${e.blockedURI}`)
    );
  });

  await register(page, newUser("csp"));
  const pages = ["/", "/biblioteca", "/biblioteca/pathfinder", "/biblioteca/pathfinder/conjuros", "/biblioteca/pathfinder/conjuros/885", "/biblioteca/pathfinder/dotes", "/biblioteca/pathfinder/reglas", "/herramientas", "/herramientas/iniciativa", "/campanas", "/perfil", "/biblioteca/contenido-casero"];
  for (const path of pages) {
    const response = await page.goto(path);
    expect(response?.headers()["content-security-policy"], path).toContain("'strict-dynamic'");
    await expect(page.locator("main")).toBeVisible();
    const sinNonce = await page.locator("script:not([nonce])").count();
    expect(sinNonce, `scripts sin nonce en ${path}`).toBe(0);
  }
  // La navegación del lado del cliente también tiene que funcionar (chunks cargados por los scripts con nonce).
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Principal" }).first();
  await nav.getByRole("button", { name: /Biblioteca/ }).click();
  await nav.getByRole("link", { name: "Conjuros" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/pathfinder\/conjuros$/);

  expect(violations).toEqual([]);
});

test("SH-08 el sitio no se puede embeber en un iframe", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});
