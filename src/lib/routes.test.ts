import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGACY_ROUTES, PRIVATE_PREFIXES, ROUTES } from "./routes";

const APP = join(process.cwd(), "src", "app");

/** true si la ruta (con :id o un id de ejemplo) tiene un page.tsx en src/app. */
function hasPage(path: string) {
  const clean = path.split("?")[0];
  const segments = clean.split("/").filter(Boolean).map((s) => (s.startsWith(":") || /^\d+$/.test(s) ? "[id]" : s));
  return existsSync(join(APP, ...segments, "page.tsx"));
}

// RT-01..03 (Etapa 1 de la reforma)
describe("rutas", () => {
  it("RT-01: cada destino de una redirección existe y no es a su vez una ruta vieja", () => {
    const sources = new Set(LEGACY_ROUTES.map(([from]) => from));
    for (const [from, to] of LEGACY_ROUTES) {
      expect(sources.has(to), `${from} → ${to} encadena otra redirección`).toBe(false);
      expect(hasPage(to), `${to} no tiene página`).toBe(true);
    }
  });

  it("RT-02: ninguna ruta vieja sigue teniendo página (si no, la redirección la taparía)", () => {
    for (const [from] of LEGACY_ROUTES.filter(([f]) => !f.startsWith("/admin/"))) {
      expect(hasPage(from), `${from} todavía tiene página`).toBe(false);
    }
  });

  it("RT-03: las rutas de la navegación tienen página", () => {
    const paths = [
      ROUTES.home,
      ROUTES.campaigns,
      ROUTES.campaign(1, "jugadores"),
      ROUTES.tools.index,
      ROUTES.tools.initiative,
      ROUTES.tools.dice,
      ROUTES.window("initiative"),
      ROUTES.window("dice"),
      ...Object.values(ROUTES.library),
      ROUTES.pf.spells,
      ROUTES.pf.spell(1),
      ROUTES.pf.spellClass(1),
      ROUTES.pf.feats,
      ROUTES.pf.feat(1),
      ROUTES.pf.rules,
      ROUTES.pf.rule(1),
      ...PRIVATE_PREFIXES,
    ];
    for (const p of paths) expect(hasPage(p), `${p} no tiene página`).toBe(true);
  });

  it("RT-05: la campaña de una herramienta va solo como ?campana= (nunca un token)", () => {
    expect(ROUTES.tools.page("initiative")).toBe(ROUTES.tools.initiative);
    expect(ROUTES.tools.page("initiative", 7)).toBe("/herramientas/iniciativa?campana=7");
    expect(ROUTES.window("dice")).toBe("/ventana/tiradas");
    expect(ROUTES.window("initiative", 7)).toBe("/ventana/iniciativa?campana=7");
  });

  it("la pestaña de la campaña va como parámetro", () => {
    expect(ROUTES.campaign(7)).toBe("/campanas/7");
    expect(ROUTES.campaign(7, "jugadores")).toBe("/campanas/7?tab=jugadores");
  });

  it("RT-07: la ficha de un personaje cuelga de su campaña (y queda bajo un prefijo privado)", () => {
    expect(ROUTES.campaignCharacter(7, 12)).toBe("/campanas/7/personajes/12");
    expect(PRIVATE_PREFIXES.some((p) => ROUTES.campaignCharacter(7, 12).startsWith(p))).toBe(true);
  });
});
