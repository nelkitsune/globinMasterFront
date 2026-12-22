import { describe, expect, it } from "vitest";
import type { CodexFacets } from "@/types/codex";
import {
  classSection,
  KEEP_ON_EDITION_CHANGE,
  KEEP_ON_KIND_CHANGE,
  URL,
  activeFilterCount,
  filtersFor,
  invalidValues,
  keepOnly,
  parseState,
  serializeState,
  SORTS,
  toApiParams,
  withValues,
} from "./filters";

/** CF-01..15 (docs/testing.md 3.x): registro de filtros y estado del Codex en la URL. */

const facets = {
  edition: "PF1E",
  type: "SPELL",
  total: 10,
  withoutSource: 1,
  books: [
    { code: "PZO1110", title: "Core Rulebook", count: 5 },
    { code: "PZO1115", title: "Advanced Player's Guide", count: 3 },
  ],
  schools: [{ code: "EVOCATION", name: "Evocación", count: 4, subschools: [] }],
  classes: [{ code: "WIZARD", name: "Mago", count: 6 }],
  lists: [{ kind: "DOMAIN", code: "FIRE", name: "Fuego", count: 2 }],
  descriptors: [{ code: "FIRE", name: "fuego", count: 2 }],
  tipos: [],
  categories: [],
  bonuses: [],
} as unknown as CodexFacets;

const spells = filtersFor("PF1E", "spells");

describe("registro de filtros", () => {
  it("CF-01: PF1 tiene sus filtros; una edición sin datos, solo libros", () => {
    expect(spells.map((d) => d.key)).toEqual(["books", "class", "level", "list", "school", "subschool", "descriptor", "components", "sr"]);
    expect(filtersFor("PF1E", "rules").map((d) => d.key)).toEqual(["books", "categories", "bonus", "priced"]);
    expect(filtersFor("DND5E_2024", "spells").map((d) => d.key)).toEqual(["books"]);
    expect(filtersFor("PF2E_REMASTER", "feats").map((d) => d.key)).toEqual(["books"]);
  });
});

describe("estado en la URL", () => {
  it("CF-02: la query es canónica (claves y valores ordenados, sin repetir)", () => {
    const a = serializeState({ escuela: ["EVOCATION"], libros: ["PZO1115", "PZO1110", "PZO1115"], q: ["bola de fuego"] });
    const b = serializeState(parseState(new URLSearchParams("q=bola+de+fuego&libros=PZO1110,PZO1115&escuela=EVOCATION")));
    expect(a).toBe(b);
    expect(a).toBe("escuela=EVOCATION&libros=PZO1110%2CPZO1115&q=bola+de+fuego");
  });

  it("CF-03: el texto puede tener comas; las listas se separan por comas", () => {
    const s = parseState(new URLSearchParams("q=a,b&clase=WIZARD,CLERIC"));
    expect(s.q).toEqual(["a,b"]);
    expect(s.clase).toEqual(["WIZARD", "CLERIC"]);
  });

  it("CF-04: cambiar un filtro vuelve a la primera página; cambiar de página no", () => {
    const s = { pagina: ["3"], clase: ["WIZARD"] };
    expect(withValues(s, "clase", ["CLERIC"])).toEqual({ clase: ["CLERIC"] });
    expect(withValues(s, URL.page, ["4"])).toEqual({ pagina: ["4"], clase: ["WIZARD"] });
    expect(withValues(s, "clase", [])).toEqual({});
  });

  it("CF-05: cambiar de edición conserva solo el texto; cambiar de tipo, texto y libros", () => {
    const s = { q: ["fuego"], libros: ["PZO1110"], modo: ["todos"], clase: ["WIZARD"], pagina: ["2"] };
    expect(keepOnly(s, KEEP_ON_EDITION_CHANGE)).toEqual({ q: ["fuego"] });
    expect(keepOnly(s, KEEP_ON_KIND_CHANGE)).toEqual({ q: ["fuego"], libros: ["PZO1110"], modo: ["todos"] });
  });
});

describe("valores inválidos", () => {
  it("CF-06: libros, clases o listas que no están en las facetas se marcan", () => {
    const s = { libros: ["PZO1110", "PZO9999"], clase: ["WIZARD", "GUNSLINGER"], lista: ["DOMAIN:FIRE", "DOMAIN:SUN"] };
    expect(invalidValues(s, spells, facets)).toEqual([
      { key: "libros", value: "PZO9999" },
      { key: "clase", value: "GUNSLINGER" },
      { key: "lista", value: "DOMAIN:SUN" },
    ]);
  });

  it("CF-07: rango fuera de límites o no numérico, y sí/no inválido", () => {
    expect(invalidValues({ nivelmin: ["12"], nivelmax: ["x"], rc: ["quizas"] }, spells, facets)).toEqual([
      { key: "nivelmin", value: "12" },
      { key: "nivelmax", value: "x" },
      { key: "rc", value: "quizas" },
    ]);
  });

  it("CF-08: sin facetas todavía no se descarta nada", () => {
    expect(invalidValues({ libros: ["CUALQUIERA"] }, spells, undefined)).toEqual([]);
  });
});

describe("parámetros de la API", () => {
  it("CF-09: traduce la URL en español a los parámetros del backend", () => {
    const s = parseState(
      new URLSearchParams("q=bola&libros=PZO1110,PZO1115&modo=todos&clase=WIZARD&nivelmin=3&nivelmax=3&descriptor=FIRE&descmodo=todos&comp=V,S&sincomp=M&rc=no&orden=-name&pagina=2")
    );
    expect(toApiParams(s, spells, "PF1E")).toEqual({
      edition: "PF1E",
      size: "24",
      q: "bola",
      books: ["PZO1110", "PZO1115"],
      booksMode: "ALL",
      class: ["WIZARD"],
      levelMin: "3",
      levelMax: "3",
      descriptor: ["FIRE"],
      descriptorsMode: "ALL",
      components: ["V", "S"],
      componentsExclude: ["M"],
      sr: "false",
      sort: "-name",
      page: "1", // en la URL la página empieza en 1
    });
  });

  it("CF-10: los valores inválidos no se mandan (el backend respondería 400)", () => {
    const s = { libros: ["PZO1110", "PZO9999"] };
    const p = toApiParams(s, spells, "PF1E", invalidValues(s, spells, facets));
    expect(p.books).toEqual(["PZO1110"]);
  });

  it("CF-11: sin fuente y categorías de reglas", () => {
    const rules = filtersFor("PF1E", "rules");
    const p = toApiParams({ sinfuente: ["si"], categoria: ["PF1_MAGICAL_WEAPON_ABILITIES"], precio: ["si"], bonusmin: ["2"] }, rules, "PF1E");
    expect(p).toMatchObject({ noSource: "true", category: ["PF1_MAGICAL_WEAPON_ABILITIES"], priced: "true", bonusMin: "2" });
  });

  it("CF-12: cuenta los filtros activos sin texto, orden ni página", () => {
    const s = { q: ["x"], orden: ["-name"], pagina: ["2"], libros: ["A", "B"], sinfuente: ["si"], clase: ["WIZARD"], nivelmin: ["1"], nivelmax: ["3"], comp: ["V"], rc: ["si"] };
    expect(activeFilterCount(s, spells)).toBe(2 + 1 + 1 + 1 + 1 + 1);
  });
});

describe("tipos de PF1 completo", () => {
  const items = filtersFor("PF1E", "items");
  const typeFacets = {
    ...facets,
    type: "ITEM",
    groups: { category: [{ code: "WEAPON", name: null, count: 565 }], damageType: [{ code: "S", name: "Cortante", count: 300 }] },
  } as unknown as CodexFacets;

  it("CF-13: cada tipo tiene sus filtros en PF1; en otra edición, solo libros", () => {
    expect(items.map((d) => d.key)).toEqual(["books", "category", "subtype", "handling", "damageType", "weaponGroup", "property", "slot", "aura"]);
    expect(filtersFor("PF1E", "templates").map((d) => d.key)).toEqual(["books", "cr", "simple", "acquired", "inherited"]);
    expect(filtersFor("DND5E_2014", "classes").map((d) => d.key)).toEqual(["books"]);
  });

  it("CF-14: los valores salen de facets.groups y los desconocidos se descartan", () => {
    const s = { categoria: ["WEAPON", "DRAGON"], dano: ["S"] };
    expect(invalidValues(s, items, typeFacets)).toEqual([{ key: "categoria", value: "DRAGON" }]);
    const p = toApiParams(s, items, "PF1E", invalidValues(s, items, typeFacets));
    expect(p).toMatchObject({ category: ["WEAPON"], damageType: ["S"] });
  });

  it("CF-16: las clases se separan en secciones; por defecto, las de personaje, y el tipo no está en el panel", () => {
    expect(classSection({})).toBe("personaje");
    expect(classSection({ seccion: ["pnj"] })).toBe("pnj");
    expect(classSection({ seccion: ["inventada"] })).toBe("personaje");
    expect(filtersFor("PF1E", "classes").map((d) => d.key)).not.toContain("classType");
  });

  it("CF-15: el tamaño de la raza no pisa el tamaño de página", () => {
    const p = toApiParams({ tamano: ["SMALL"] }, filtersFor("PF1E", "races"), "PF1E", [], 24);
    expect(p).toMatchObject({ raceSize: ["SMALL"], size: "24" });
  });

  it("CF-17: habilidades (V76): característica, solo entrenada, penalizador, opcionales y clase; orden del libro", () => {
    const skills = filtersFor("PF1E", "skills");
    expect(skills.map((d) => d.key)).toEqual(["books", "ability", "trainedOnly", "armorPenalty", "optional", "class"]);
    const p = toApiParams({ caracteristica: ["DEX"], entrenada: ["si"], armadura: ["si"], clase: ["8"], orden: ["book"] }, skills, "PF1E", [], 50);
    expect(p).toMatchObject({ ability: ["DEX"], trainedOnly: "true", armorPenalty: "true", class: ["8"], sort: "book", size: "50" });
    expect(SORTS.skills).toContain("book");
    expect(filtersFor("DND5E_2014", "skills").map((d) => d.key)).toEqual(["books"]);
  });
});
