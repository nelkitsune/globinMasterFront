/**
 * Ediciones de reglas que tiene la biblioteca. El código es el del backend (`Edition`); el slug es el
 * segmento de la ruta (`/biblioteca/pf1/conjuros`). Agregar una edición: una fila acá, sus textos en
 * `codex.editions.*` y, si tiene filtros propios, su entrada en `filters.ts`.
 */
import type { CodexKind, CodexTypeKind } from "@/lib/routes";
import type { EditionCode } from "@/types/content";

export type GameSystem = "pathfinder" | "dnd";

export type EditionInfo = { code: EditionCode; slug: string; system: GameSystem; short: string };

export const EDITIONS: readonly EditionInfo[] = [
  { code: "PF1E", slug: "pf1", system: "pathfinder", short: "PF1" },
  { code: "PF2E_REMASTER", slug: "pf2r", system: "pathfinder", short: "PF2r" },
  { code: "DND5E_2014", slug: "dnd5-2014", system: "dnd", short: "5e 2014" },
  { code: "DND5E_2024", slug: "dnd5-2024", system: "dnd", short: "5e 2024" },
];

export const DEFAULT_EDITION = EDITIONS[0];

export function editionBySlug(slug: string | undefined): EditionInfo | undefined {
  return EDITIONS.find((e) => e.slug === slug);
}

/** Edición de un código del backend; null si no está en la biblioteca (por ejemplo, PF2E legado). */
export function editionByCode(code: string | null | undefined): EditionInfo | undefined {
  return EDITIONS.find((e) => e.code === code);
}

export function editionsOf(system: GameSystem): EditionInfo[] {
  return EDITIONS.filter((e) => e.system === system);
}

/** Tipos de contenido del Codex; el segmento de ruta de cada uno está en lib/routes.ts. */
export { KIND_SEGMENT, type CodexKind, type CodexTypeKind } from "@/lib/routes";
/** Tipos que tiene toda edición (con contenido oficial o casero). */
export const BASE_KINDS: readonly CodexKind[] = ["spells", "feats", "rules"];
/** Tipos solo de PF1 (contenido oficial importado, sin contenido casero). */
export const TYPE_KINDS: readonly CodexTypeKind[] = ["classes", "races", "skills", "abilities", "items", "templates", "tables"];
export const CODEX_KINDS: readonly CodexKind[] = [...BASE_KINDS, ...TYPE_KINDS];

/** Sección de libro con la introducción del capítulo de habilidades (V76, `book_sections`). */
export const SKILLS_INTRO = "PF1_SKILLS_INTRO";
/** Sección de libro con la introducción del capítulo de dotes y la Tabla 5-1 (V78). */
export const FEATS_INTRO = "PF1_FEATS_INTRO";
/** Sección de libro con la introducción del capítulo de equipo y las tablas 6-1 a 6-9 (V79). */
export const ITEMS_INTRO = "PF1_EQUIPMENT_INTRO";
/** Tipos con página de introducción del libro básico (`/biblioteca/pf1/<tipo>/introduccion`); solo en PF1. */
export const INTRO_KINDS: readonly CodexKind[] = ["skills", "feats", "items"];

export function isTypeKind(kind: CodexKind): kind is CodexTypeKind {
  return (TYPE_KINDS as readonly string[]).includes(kind);
}

/** Tipos de una edición: los de PF1 completo solo existen en PF1. */
export function kindsOf(edition: EditionCode): readonly CodexKind[] {
  return edition === "PF1E" ? CODEX_KINDS : BASE_KINDS;
}
