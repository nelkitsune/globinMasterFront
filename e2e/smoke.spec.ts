import { test, expect } from "@playwright/test";

test("la portada carga en español @mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tu mesa de rol, en orden.");
});

test("el compendio trae datos reales del backend", async ({ page }) => {
  await page.goto("/biblioteca/pathfinder/reglas");
  await expect(page.getByRole("heading", { name: "Estados" })).toBeVisible();
});
