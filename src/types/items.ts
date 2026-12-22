import type { CodexItem, ItemExtra } from "@/types/codex";
import type { EditionCode } from "@/types/content";

/** Textos de un objeto casero en un idioma. */
export interface ItemText {
  name: string;
  description: string | null;
}

/**
 * Alta o edición de un objeto casero (`/api/items`). Los campos que no corresponden a la categoría van en
 * null: el backend los rechaza (400) según el esquema de la edición (`lib/items/schema.ts`).
 */
export interface ItemRequest {
  edition: EditionCode;
  category: string;
  subtype: string | null;
  /** En piezas de cobre. */
  priceCp: number | null;
  /** En libras, con hasta 2 decimales. */
  weight: number | null;
  weaponHandling: string | null;
  damageSmall: string | null;
  damageMedium: string | null;
  critRange: number | null;
  critMult: number | null;
  rangeFt: number | null;
  armorType: string | null;
  armorBonus: number | null;
  maxDex: number | null;
  armorCheckPenalty: number | null;
  spellFailure: number | null;
  damageTypes: string[] | null;
  weaponGroups: string[] | null;
  properties: string[] | null;
  /** Solo objetos mágicos: ranura (`SLOT`), nivel de lanzador (1-20) y escuela del aura. */
  slot: string | null;
  casterLevel: number | null;
  auraSchool: string | null;
  /** Solo varitas (1-50) y bastones (1-10). */
  charges: number | null;
  translations: Partial<Record<"es" | "en", ItemText>>;
}

/** Ficha de un objeto (casero u oficial) por `/api/items/{id}`: la tarjeta del Codex y los textos. */
export interface ItemResponse {
  item: CodexItem;
  description: string | null;
  sourceText: string | null;
  extra: ItemExtra;
  homebrew: boolean;
  ownerId: number | null;
}
