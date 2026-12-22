import type { CodexParams } from "@/api/codexApi";
import type { CodexFacets } from "@/types/codex";
import type { EditionCode } from "@/types/content";
import type { CodexKind } from "./editions";

/**
 * Registro de filtros del Codex por edición y tipo. Cada filtro dice qué clave usa en la URL (en
 * español, para que se pueda compartir) y cuál en la API. Las opciones salen de las facetas del backend,
 * nunca de listas fijas, salvo las de enumeraciones del propio modelo (componentes, tipos de requisito).
 *
 * Solo se registran filtros que el backend aplica de verdad: una edición sin datos propios tiene solo
 * texto y libros.
 */

/** Facetas que se usan como opciones de un filtro de selección múltiple. */
export type FacetKey = "classes" | "lists" | "schools" | "subschools" | "descriptors" | "tipos" | "prereqKinds" | "group";

export type FilterDef =
  | { key: "books"; kind: "books" }
  | { key: string; kind: "multi"; facet: FacetKey; url: string; api: string; modeUrl?: string; modeApi?: string }
  | { key: string; kind: "range"; url: [string, string]; api: [string, string]; bounds: [number, number] }
  | { key: string; kind: "bool"; url: string; api: string }
  | { key: "components"; kind: "components" }
  | { key: "categories"; kind: "tree" };

const books: FilterDef = { key: "books", kind: "books" };

/**
 * Filtro de los tipos de PF1 completo: sus opciones salen de `facets.groups[api]`. Los valores fijos
 * (categoría, progresión…) llegan sin nombre y se traducen con `codex.v.<api>.<código>`.
 */
const group = (key: string, url: string, api = key): FilterDef => ({ key, kind: "multi", facet: "group", url, api });

const PF1: Record<CodexKind, FilterDef[]> = {
  spells: [
    books,
    { key: "class", kind: "multi", facet: "classes", url: "clase", api: "class" },
    { key: "level", kind: "range", url: ["nivelmin", "nivelmax"], api: ["levelMin", "levelMax"], bounds: [0, 9] },
    { key: "list", kind: "multi", facet: "lists", url: "lista", api: "list" },
    { key: "school", kind: "multi", facet: "schools", url: "escuela", api: "school" },
    { key: "subschool", kind: "multi", facet: "subschools", url: "subescuela", api: "subschool" },
    {
      key: "descriptor",
      kind: "multi",
      facet: "descriptors",
      url: "descriptor",
      api: "descriptor",
      modeUrl: "descmodo",
      modeApi: "descriptorsMode",
    },
    { key: "components", kind: "components" },
    { key: "sr", kind: "bool", url: "rc", api: "sr" },
  ],
  feats: [
    books,
    { key: "tipo", kind: "multi", facet: "tipos", url: "tipo", api: "tipo", modeUrl: "tipomodo", modeApi: "tiposMode" },
    { key: "hasPrereqs", kind: "bool", url: "conreq", api: "hasPrereqs" },
    { key: "prereqKind", kind: "multi", facet: "prereqKinds", url: "req", api: "prereqKind" },
  ],
  rules: [
    books,
    { key: "categories", kind: "tree" },
    { key: "bonus", kind: "range", url: ["bonusmin", "bonusmax"], api: ["bonusMin", "bonusMax"], bounds: [1, 10] },
    { key: "priced", kind: "bool", url: "precio", api: "priced" },
  ],
  items: [
    books,
    group("category", "categoria"),
    group("subtype", "subtipo"),
    group("handling", "manejo"),
    group("damageType", "dano"),
    group("weaponGroup", "grupo"),
    group("property", "propiedad"),
    group("slot", "ranura"),
    group("aura", "aura"),
  ],
  // El tipo de clase no es un filtro del panel: son las pestañas de CLASS_SECTIONS.
  classes: [
    books,
    group("hitDie", "dg"),
    group("bab", "ataque"),
    { key: "casting", kind: "bool", url: "lanza", api: "casting" },
    group("tradition", "tradicion"),
  ],
  races: [books, group("group", "grupo"), group("raceSize", "tamano"), group("creatureType", "tipo")],
  abilities: [books, group("kind", "origen"), group("abilityType", "tipo"), group("class", "clase"), group("tag", "etiqueta")],
  templates: [
    books,
    { key: "cr", kind: "range", url: ["vdmin", "vdmax"], api: ["crMin", "crMax"], bounds: [-1, 5] },
    { key: "simple", kind: "bool", url: "simple", api: "simple" },
    { key: "acquired", kind: "bool", url: "adquirida", api: "acquired" },
    { key: "inherited", kind: "bool", url: "heredada", api: "inherited" },
  ],
  tables: [books, group("group", "grupo")],
  // La clase cuenta también por especialidad (Saber (arcano) cuenta para Saber).
  skills: [
    books,
    group("ability", "caracteristica"),
    { key: "trainedOnly", kind: "bool", url: "entrenada", api: "trainedOnly" },
    { key: "armorPenalty", kind: "bool", url: "armadura", api: "armorPenalty" },
    { key: "optional", kind: "bool", url: "opcional", api: "optional" },
    group("class", "clase"),
  ],
};

/** Ediciones sin datos propios todavía: texto y libros (que vienen vacíos hasta que haya contenido). */
const BASIC: Record<CodexKind, FilterDef[]> = Object.fromEntries(Object.keys(PF1).map((k) => [k, [books]])) as Record<
  CodexKind,
  FilterDef[]
>;

export function filtersFor(edition: EditionCode, kind: CodexKind): FilterDef[] {
  return (edition === "PF1E" ? PF1 : BASIC)[kind];
}

/** Órdenes que acepta cada tipo (el backend responde 400 a cualquier otro). */
export const SORTS: Record<CodexKind, string[]> = {
  spells: ["name", "-name"],
  feats: ["name", "-name"],
  rules: ["name", "-name", "bonus"],
  items: ["name", "-name", "price", "-price"],
  classes: ["name", "-name"],
  races: ["name", "-name"],
  abilities: ["name", "-name"],
  templates: ["name", "-name", "cr"],
  tables: ["name", "-name"],
  skills: ["name", "-name", "book"],
};

/** Tipos de requisito filtrables (enumeración del modelo, no texto del juego). */
export const PREREQ_KINDS = ["FEAT", "ABILITY_SCORE", "BAB", "SKILL_RANKS", "CHAR_LEVEL", "CLASS_LEVEL", "CASTER_LEVEL", "CAN_CAST"];

export const COMPONENTS = ["V", "S", "M", "F", "DF"] as const;

// =========================================================================== estado en la URL

/** Claves fijas de la URL (el resto sale de los filtros). */
export const URL = {
  q: "q",
  books: "libros",
  booksMode: "modo",
  noSource: "sinfuente",
  components: "comp",
  componentsExclude: "sincomp",
  categories: "categoria",
  sort: "orden",
  page: "pagina",
  section: "seccion",
} as const;

/**
 * Secciones de la lista de clases (pestañas): las de personaje primero y por defecto; las que no usan los
 * jugadores (PNJ como el plebeyo, caminos míticos, dados de golpe raciales, familiar) van aparte.
 */
export const CLASS_SECTIONS = [
  { id: "personaje", types: ["BASE"] },
  { id: "prestigio", types: ["PRESTIGE"] },
  { id: "pnj", types: ["NPC"] },
  { id: "miticas", types: ["MYTHIC"] },
  { id: "otras", types: ["RACIAL_HD", "COMPANION"] },
] as const;

export type ClassSection = (typeof CLASS_SECTIONS)[number]["id"];

/** Sección elegida en la URL; una desconocida o ninguna = clases de personaje. */
export function classSection(state: CodexState): ClassSection {
  const v = state[URL.section]?.[0];
  return CLASS_SECTIONS.find((s) => s.id === v)?.id ?? "personaje";
}

/** Estado de búsqueda: clave de la URL → valores. Un valor de lista va separado por comas en la URL. */
export type CodexState = Record<string, string[]>;

/** Claves que se conservan al cambiar de tipo dentro de la misma edición. */
export const KEEP_ON_KIND_CHANGE = [URL.q, URL.books, URL.booksMode, URL.noSource];
/** Al cambiar de edición solo queda el texto (libros, clases y escuelas son de otra edición). */
export const KEEP_ON_EDITION_CHANGE = [URL.q];

export function parseState(search: URLSearchParams): CodexState {
  const state: CodexState = {};
  search.forEach((value, key) => {
    const values = key === URL.q ? [value] : value.split(",").map((v) => v.trim()).filter(Boolean);
    if (values.length && values.some((v) => v !== "")) state[key] = [...(state[key] ?? []), ...values];
  });
  return state;
}

/** Query canónica: claves ordenadas, listas ordenadas y sin repetir (una misma búsqueda, una misma URL). */
export function serializeState(state: CodexState): string {
  const out = new URLSearchParams();
  for (const key of Object.keys(state).sort()) {
    const values = key === URL.q ? state[key] : [...new Set(state[key])].sort();
    const joined = values.join(",").trim();
    if (joined) out.set(key, joined);
  }
  return out.toString();
}

/** Cambia una clave; cualquier cambio que no sea la página vuelve a la primera. */
export function withValues(state: CodexState, key: string, values: string[]): CodexState {
  const next: CodexState = { ...state };
  if (values.length && values.some(Boolean)) next[key] = values;
  else delete next[key];
  if (key !== URL.page) delete next[URL.page];
  return next;
}

export function keepOnly(state: CodexState, keys: readonly string[]): CodexState {
  return Object.fromEntries(Object.entries(state).filter(([k]) => keys.includes(k)));
}

/** Valores admitidos por cada filtro de selección (según las facetas), para descartar los de una URL vieja. */
export function allowedValues(def: FilterDef, facets: CodexFacets | undefined): Set<string> | null {
  if (!facets) return null;
  if (def.kind === "books") return new Set(facets.books.map((b) => b.code));
  if (def.kind === "tree") return new Set(facets.categories.map((c) => c.code));
  if (def.kind === "components") return new Set(COMPONENTS);
  if (def.kind !== "multi") return null;
  switch (def.facet) {
    case "classes":
      return new Set(facets.classes.map((c) => c.code));
    case "lists":
      return new Set(facets.lists.map((l) => `${l.kind}:${l.code}`));
    case "schools":
      return new Set(facets.schools.map((s) => s.code));
    case "subschools":
      return new Set(facets.schools.flatMap((s) => s.subschools.map((x) => x.code)));
    case "descriptors":
      return new Set(facets.descriptors.map((d) => d.code));
    case "tipos":
      return new Set(facets.tipos.map((t) => t.code));
    case "prereqKinds":
      return new Set(PREREQ_KINDS);
    case "group":
      return new Set((facets.groups?.[def.api] ?? []).map((x) => x.code));
  }
}

/** Claves de URL de un filtro (para chips, conteo y limpieza). */
export function urlKeysOf(def: FilterDef): string[] {
  switch (def.kind) {
    case "books":
      return [URL.books, URL.booksMode, URL.noSource];
    case "multi":
      return def.modeUrl ? [def.url, def.modeUrl] : [def.url];
    case "range":
      return [...def.url];
    case "bool":
      return [def.url];
    case "components":
      return [URL.components, URL.componentsExclude];
    case "tree":
      return [URL.categories];
  }
}

/** Valores de la URL que no existen en las facetas: se descartan y se avisan en un chip. */
export type InvalidValue = { key: string; value: string };

export function invalidValues(state: CodexState, defs: FilterDef[], facets: CodexFacets | undefined): InvalidValue[] {
  const out: InvalidValue[] = [];
  for (const def of defs) {
    const allowed = allowedValues(def, facets);
    const keys =
      def.kind === "books" ? [URL.books] : def.kind === "multi" ? [def.url] : def.kind === "tree" ? [URL.categories]
        : def.kind === "components" ? [URL.components, URL.componentsExclude] : [];
    if (allowed) for (const key of keys) for (const value of state[key] ?? []) if (!allowed.has(value)) out.push({ key, value });
    if (def.kind === "range") {
      for (const key of def.url) {
        const v = state[key]?.[0];
        if (v !== undefined && !(Number.isInteger(Number(v)) && Number(v) >= def.bounds[0] && Number(v) <= def.bounds[1])) {
          out.push({ key, value: v });
        }
      }
    }
    if (def.kind === "bool") {
      const v = state[def.url]?.[0];
      if (v !== undefined && v !== "si" && v !== "no") out.push({ key: def.url, value: v });
    }
  }
  return out;
}

/** Estado de la URL → parámetros de la API, sin los valores inválidos. */
export function toApiParams(
  state: CodexState,
  defs: FilterDef[],
  edition: EditionCode,
  invalid: InvalidValue[] = [],
  size = 24
): CodexParams {
  const bad = new Set(invalid.map((i) => `${i.key}=${i.value}`));
  const valid = (key: string) => (state[key] ?? []).filter((v) => !bad.has(`${key}=${v}`));
  const first = (key: string) => valid(key)[0];
  const params: CodexParams = { edition, size: String(size) };
  const q = first(URL.q)?.trim();
  if (q) params.q = q;
  for (const def of defs) {
    switch (def.kind) {
      case "books":
        if (valid(URL.books).length) params.books = valid(URL.books);
        if (first(URL.booksMode) === "todos") params.booksMode = "ALL";
        if (first(URL.noSource) === "si") params.noSource = "true";
        break;
      case "multi":
        if (valid(def.url).length) params[def.api] = valid(def.url);
        if (def.modeUrl && def.modeApi && first(def.modeUrl) === "todos") params[def.modeApi] = "ALL";
        break;
      case "range":
        if (first(def.url[0]) !== undefined) params[def.api[0]] = first(def.url[0])!;
        if (first(def.url[1]) !== undefined) params[def.api[1]] = first(def.url[1])!;
        break;
      case "bool":
        if (first(def.url) === "si") params[def.api] = "true";
        if (first(def.url) === "no") params[def.api] = "false";
        break;
      case "components":
        if (valid(URL.components).length) params.components = valid(URL.components);
        if (valid(URL.componentsExclude).length) params.componentsExclude = valid(URL.componentsExclude);
        break;
      case "tree":
        if (valid(URL.categories).length) params.category = valid(URL.categories);
        break;
    }
  }
  const sort = first(URL.sort);
  if (sort) params.sort = sort;
  const page = Number(first(URL.page));
  if (Number.isInteger(page) && page > 1) params.page = String(page - 1); // en la URL, la página empieza en 1
  return params;
}

/** Cantidad de filtros activos (para el botón "Filtros (n)" del celular). Sin contar texto, orden ni página. */
export function activeFilterCount(state: CodexState, defs: FilterDef[]): number {
  return defs.reduce((n, def) => {
    if (def.kind === "books") return n + (state[URL.books]?.length ?? 0) + (state[URL.noSource] ? 1 : 0);
    if (def.kind === "multi") return n + (state[def.url]?.length ?? 0);
    if (def.kind === "range") return n + (state[def.url[0]] || state[def.url[1]] ? 1 : 0);
    if (def.kind === "bool") return n + (state[def.url] ? 1 : 0);
    if (def.kind === "components") return n + (state[URL.components]?.length ?? 0) + (state[URL.componentsExclude]?.length ?? 0);
    return n + (state[URL.categories]?.length ?? 0);
  }, 0);
}
