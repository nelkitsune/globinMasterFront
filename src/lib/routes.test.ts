import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGACY_ROUTES, PRIVATE_PREFIXES, ROUTES } from "./routes";
import { CODEX_KINDS, EDITIONS } from "./codex/editions";

const APP = join(process.cwd(), "src", "app");

/** true si la ruta (con :id o un id de ejemplo) tiene un page.tsx en src/app. */
function hasPage(path: string) {
  const clean = path.split("?")[0];
  const parts = clean.split("/").filter(Boolean);
  const segments = parts.map((s, i) =>
    // El segundo segmento de /biblioteca/<slug> es la edición (ruta dinámica [edicion]).
    i === 1 && parts[0] === "biblioteca" && EDITIONS.some((e) => e.slug === s)
      ? "[edicion]"
      : s.startsWith(":") || /^\d+$/.test(s)
        ? "[id]"
        : s
  );
  return existsSync(join(APP, ...segments, "page.tsx"));
}

// RT-01..03 (Etapa 1 de la reforma)
describe("rutas", () => {
  it("RT-01: cada destino de una redirección existe y no es a su vez una ruta vieja", () => {
    const sources = new Set(LEGACY_ROUTES.map(([from]) => from));
    for (const [from, to] of LEGACY_ROUTES) {
      expect(sources.has(to), `${from} → ${to} encadena otra redirección`).toBe(false);
      // Un comodín (:path+) cubre varias páginas: las revisa RT-03 una por una.
      if (to.includes(":path")) continue;
      expect(hasPage(to), `${to} no tiene página`).toBe(true);
    }
  });

  it("RT-02: ninguna ruta vieja sigue teniendo página (si no, la redirección la taparía)", () => {
    for (const [from] of LEGACY_ROUTES.filter(([f]) => !f.startsWith("/admin/") && !f.includes(":path"))) {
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
      ...(Object.values(ROUTES.library) as unknown[]).filter((r): r is string => typeof r === "string"),
      ROUTES.library.homebrewItem(1),
      ROUTES.pf.items,
      ROUTES.pf.item(1),
      ROUTES.pf.itemsIntro,
      ROUTES.pf.spells,
      ROUTES.pf.spell(1),
      ROUTES.pf.spellClass(1),
      ROUTES.pf.feats,
      ROUTES.pf.feat(1),
      ROUTES.pf.rules,
      ROUTES.pf.rule(1),
      ...EDITIONS.flatMap((e) => CODEX_KINDS.flatMap((k) => [ROUTES.codex.list(e.slug, k), ROUTES.codex.item(e.slug, k, 1)])),
      ...PRIVATE_PREFIXES,
    ];
    for (const p of paths) expect(hasPage(p), `${p} no tiene página`).toBe(true);
  });

  it("RT-05: la campaña de una herramienta va solo como ?campana= (nunca un token)", () => {
    expect(ROUTES.tools.page("initiative")).toBe(ROUTES.tools.initiative);
    expect(ROUTES.tools.page("initiative", 7)).toBe("/herramientas/iniciativa?campana=7");
    expect(ROUTES.window("dice")).toBe("/ventana/tiradas");
    expect(ROUTES.window("crafting", 3)).toBe("/ventana/fabricacion?campana=3");
    expect(ROUTES.tools.page("crafting")).toBe(ROUTES.tools.crafting);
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
