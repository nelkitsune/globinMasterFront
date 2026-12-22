import type { EditionCode } from "@/types/content";

/**
 * Qué campos tiene un objeto casero en cada edición. Es el espejo del backend (`items/ItemSchema` y
 * `Pf1ItemSchema`): el formulario muestra solo los campos de la categoría elegida y valida los mismos rangos,
 * y el backend vuelve a validar todo. Para sumar una edición, se agrega su esquema acá y en el backend.
 */
export type ItemFieldGroup = "weapon" | "armor" | "magic";

export interface ItemCategorySchema {
  /** Subtipos (`ITEM_SUBTYPE`) que acepta la categoría; los nombres salen de las facetas del Codex. */
  subtypes: readonly string[];
  /** Grupo de campos propios: los de arma, los de armadura y escudo, los de objeto mágico, o ninguno (solo precio y peso). */
  group: ItemFieldGroup | null;
  /** Tipos de armadura de la categoría (solo armaduras y escudos). */
  armorTypes?: readonly string[];
  /** Los nombres de los subtipos salen de `itemForm.subtypes` (el Codex no tiene ejemplos de todos). */
  ownLabels?: boolean;
}

export interface ItemSchema {
  categories: Readonly<Record<string, ItemCategorySchema>>;
  handling: readonly string[];
  damageTypes: readonly string[];
  /** Ranuras de los objetos maravillosos (`SLOT`); el anillo va siempre en la de anillo. */
  slots: readonly string[];
  /** Cargas máximas por tipo de objeto mágico (varita 50, bastón 10); los demás no tienen cargas. */
  maxCharges: Readonly<Record<string, number>>;
  /** Escuelas del aura de los objetos mágicos. */
  auraSchools: readonly string[];
  /** Daño de una o dos cabezas: "1d8", "2d4", "1" o "1d6/1d4". */
  damage: RegExp;
  limits: {
    priceGp: number;
    weight: number;
    critRange: [number, number];
    critMult: [number, number];
    rangeFt: number;
    armor: number;
    spellFailure: number;
    casterLevel: [number, number];
    tags: number;
  };
}

const PF1: ItemSchema = {
  categories: {
    WEAPON: { subtypes: ["simple", "martial", "exotic"], group: "weapon" },
    ARMOR: { subtypes: ["armor"], group: "armor", armorTypes: ["lightArmor", "mediumArmor", "heavyArmor"] },
    SHIELD: { subtypes: ["shield"], group: "armor", armorTypes: ["lightShield", "heavyShield", "towerShield"] },
    GEAR: {
      subtypes: ["adventuring", "tool", "clothing", "food", "animal", "animalGear", "vehicle", "tradeGoods", "entertainment", "gear"],
      group: null,
    },
    // Las pociones son objetos mágicos (capítulo 15), no consumibles alquímicos.
    CONSUMABLE: { subtypes: ["poison", "reagent", "remedy", "misc"], group: null },
    // En el orden del capítulo 15 del libro básico.
    MAGIC: { subtypes: ["potion", "ring", "rod", "scroll", "staff", "wand", "wondrous"], group: "magic", ownLabels: true },
    OTHER: { subtypes: [], group: null },
  },
  handling: ["light", "1h", "2h", "ranged"],
  damageTypes: ["bludgeoning", "piercing", "slashing"],
  // Las del libro básico, en el orden del capítulo 15.
  slots: ["belt", "body", "eyes", "feet", "hands", "head", "headband", "neck", "shoulders", "wrists", "slotless"],
  maxCharges: { wand: 50, staff: 10 },
  auraSchools: ["ABJURATION", "CONJURATION", "DIVINATION", "ENCHANTMENT", "EVOCATION", "ILLUSION", "NECROMANCY", "TRANSMUTATION", "UNIVERSAL"],
  damage: /^(?:\d{1,2}d\d{1,3}|\d{1,2})(?:\/(?:\d{1,2}d\d{1,3}|\d{1,2}))?$/i,
  limits: {
    priceGp: 10_000_000_000,
    weight: 999_999.99,
    critRange: [2, 20],
    critMult: [2, 6],
    rangeFt: 10_000,
    armor: 30,
    spellFailure: 100,
    casterLevel: [1, 20],
    tags: 12,
  },
};

/** Ediciones con objetos caseros. Crear en otra da 400 en el backend (`error.item.editionNotSupported`). */
export const ITEM_SCHEMAS: Partial<Record<EditionCode, ItemSchema>> = { PF1E: PF1 };

export function itemSchemaOf(edition: EditionCode): ItemSchema | null {
  return ITEM_SCHEMAS[edition] ?? null;
}
