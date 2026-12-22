import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * NL-01 (RF5-05): cada tipo del Codex con ficha tiene su `loading.tsx`, en el segmento donde se separan la
 * lista y la ficha. Sin él, en producción el clic de la lista a la ficha a veces no navega (ver
 * `components/codex/CodexLoading.tsx`).
 */
describe("límites de carga del Codex", () => {
  it("NL-01: cada tipo con ficha tiene su loading.tsx", () => {
    const root = join(process.cwd(), "src", "app", "biblioteca", "[edicion]");
    const kinds = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    const withDetail = kinds.filter((k) => existsSync(join(root, k, "[id]")));
    expect(withDetail.length).toBeGreaterThanOrEqual(10);
    expect(withDetail.filter((k) => !existsSync(join(root, k, "loading.tsx")))).toEqual([]);
  });
});
