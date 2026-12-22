import type { CodexItem } from "@/types/codex";
import type {
  MaterialArmorCategory,
  MaterialHandling,
  MaterialKind,
  MaterialOption,
  MaterialRequest,
} from "@/types/crafting";

/**
 * Material especial elegido en los asistentes (R-MAT, libro básico págs. 153-155). El front no calcula precios:
 * solo arma el pedido. Con un objeto de la biblioteca, el servidor deduce el tipo, el manejo, la categoría y el
 * peso; a mano los escribe el usuario.
 */
export interface MaterialForm {
  /** Código del material; vacío = sin material. */
  code: string;
  /** El usuario confirma que el objeto cumple el requisito del material (metal o madera). */
  composition: boolean;
  /** Arma doble: el material en las dos cabezas o en una sola. */
  heads: "BOTH" | "ONE";
  /** A mano: qué es el objeto. */
  kind: MaterialKind | "";
  handling: MaterialHandling | "";
  armorCategory: MaterialArmorCategory | "";
  /** A mano: peso en libras, como lo escribe el usuario. */
  weight: string;
}

export const EMPTY_MATERIAL: MaterialForm = {
  code: "",
  composition: false,
  heads: "BOTH",
  kind: "",
  handling: "",
  armorCategory: "",
  weight: "",
};

export const MATERIAL_KINDS: MaterialKind[] = ["WEAPON", "DOUBLE_WEAPON", "AMMO", "ARMOR", "SHIELD", "OTHER"];
export const MATERIAL_HANDLINGS: MaterialHandling[] = ["LIGHT", "ONE_HANDED", "TWO_HANDED"];
export const MATERIAL_ARMOR_CATEGORIES: MaterialArmorCategory[] = ["LIGHT", "MEDIUM", "HEAVY"];

/** Categorías de la biblioteca a las que se les aplica un material. */
export const MATERIAL_CATEGORIES = ["WEAPON", "ARMOR", "SHIELD"];

/** Arma doble de la biblioteca (propiedad `dbl` de Foundry). */
export function isDoubleWeapon(item: CodexItem | null): boolean {
  return item !== null && item.category === "WEAPON" && item.properties.some((p) => p.code === "dbl");
}

/** El material pide una confirmación del usuario sobre de qué está hecho el objeto. */
export function needsComposition(option: MaterialOption | undefined): boolean {
  return option !== undefined && option.requires !== "ARMOR_OR_SHIELD";
}

/** Peso en libras: número mayor que 0 con hasta 2 decimales. */
export function isWeight(text: string): boolean {
  const t = text.trim().replace(",", ".");
  return /^\d{1,5}(\.\d{1,2})?$/.test(t) && Number(t) > 0;
}

export type MaterialErrors = Partial<Record<keyof MaterialForm, string>>;

/**
 * Errores del material (claves de `crafting.errors.*`). `required`: en la categoría «Material especial» hay que
 * elegir uno; en los demás asistentes es opcional.
 */
export function validateMaterial(
  m: MaterialForm,
  opts: { manual: boolean; required: boolean; options: MaterialOption[]; kind?: MaterialKind },
): MaterialErrors {
  const e: MaterialErrors = {};
  if (!m.code) {
    if (opts.required) e.code = "materialRequired";
    return e;
  }
  const option = opts.options.find((o) => o.code === m.code);
  if (needsComposition(option) && !m.composition) e.composition = "materialComposition";
  if (opts.manual) {
    if (!opts.kind && !m.kind) e.kind = "materialKindRequired";
    if (m.weight.trim() && !isWeight(m.weight)) e.weight = "materialWeightInvalid";
  }
  return e;
}

/**
 * Pedido del material; undefined sin material (o si falta el tipo a mano). `kind`: el tipo ya se sabe (en un
 * objeto mágico sale del tipo elegido) y el usuario no lo elige.
 */
export function materialRequest(
  m: MaterialForm,
  opts: { manual: boolean; item: CodexItem | null; kind?: MaterialKind },
): MaterialRequest | undefined {
  if (!m.code) return undefined;
  const req: MaterialRequest = { code: m.code, composition: m.composition };
  if (opts.manual) {
    const kind = opts.kind ?? m.kind;
    if (!kind) return undefined;
    req.kind = kind;
    if (kind === "WEAPON" && m.handling) req.handling = m.handling;
    if (kind === "ARMOR" && m.armorCategory) req.armorCategory = m.armorCategory;
    if (kind === "DOUBLE_WEAPON") req.heads = m.heads;
    if (isWeight(m.weight)) req.weightLb = m.weight.trim().replace(",", ".");
  } else if (isDoubleWeapon(opts.item)) {
    req.heads = m.heads;
  }
  return req;
}
