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
  /**
   * Peso en libras, como lo escribe el usuario. A mano, el del objeto; con uno de la biblioteca, cuánto pesa la parte
   * hecha de ese material (viene con el peso del objeto). Solo cuenta si el material se cobra por libra.
   */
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

/** Categorías de la biblioteca a las que se les puede aplicar un material. */
const MATERIAL_CATEGORIES = ["WEAPON", "ARMOR", "SHIELD", "GEAR"];
/** Equipo que no se hace de metal ni de madera (comida, hierbas, reactivos, remedios, animales, mercancías). */
const NO_MATERIAL_SUBTYPES = ["food", "herb", "reagent", "remedy", "animal", "tradeGoods"];
/** Filas a mano de alquimia: lo que se fabrica con ellas no lleva material. */
const NO_MATERIAL_SKILLS = ["craft.alchemy"];
/** Munición (Foundry): el material se cobra por unidad. */
const AMMO_SUBTYPES = ["arrow", "bolt", "repeatingBolt", "slingBullet"];

/**
 * El objeto puede llevar un material especial. Biblioteca: armas, armaduras, escudos y equipo de metal o madera
 * (no comida, hierbas, consumibles ni venenos). A mano: cualquier fila que no sea de alquimia.
 */
export function allowsMaterial(item: CodexItem | null, opts: { manual: boolean; rowSkill?: string | null }): boolean {
  if (opts.manual) return Boolean(opts.rowSkill) && !NO_MATERIAL_SKILLS.includes(opts.rowSkill!);
  if (!item || !MATERIAL_CATEGORIES.includes(item.category)) return false;
  return !NO_MATERIAL_SUBTYPES.includes(item.subtype?.code ?? "");
}

/** Arma doble de la biblioteca (propiedad `dbl` de Foundry). */
export function isDoubleWeapon(item: CodexItem | null): boolean {
  return item !== null && item.category === "WEAPON" && item.properties.some((p) => p.code === "dbl");
}

/** Qué es el objeto para el material: lo mismo que deduce el servidor (`MaterialSupport.spec`). */
export interface MaterialTarget {
  kind: MaterialKind;
  handling?: MaterialHandling | "";
  armorCategory?: MaterialArmorCategory | "";
  heads?: "BOTH" | "ONE";
}

/** Tipo, manejo y categoría de un objeto de la biblioteca, como los deduce el servidor. */
export function materialTargetOf(item: CodexItem, heads: "BOTH" | "ONE" = "BOTH"): MaterialTarget {
  const handling = ({ light: "LIGHT", "1h": "ONE_HANDED", "2h": "TWO_HANDED" } as Record<string, MaterialHandling>)[item.handling?.code ?? ""] ?? "";
  const armorCategory = ({ lightArmor: "LIGHT", mediumArmor: "MEDIUM", heavyArmor: "HEAVY" } as Record<string, MaterialArmorCategory>)[item.armorType?.code ?? ""] ?? "";
  switch (item.category) {
    case "WEAPON":
      if (AMMO_SUBTYPES.includes(item.subtype?.code ?? "")) return { kind: "AMMO" };
      return isDoubleWeapon(item) ? { kind: "DOUBLE_WEAPON", heads } : { kind: "WEAPON", handling };
    case "ARMOR":
      return { kind: "ARMOR", armorCategory };
    case "SHIELD":
      return { kind: "SHIELD" };
    default:
      return { kind: "OTHER" };
  }
}

/** Precios del material que se buscan, del más específico al más general (igual que `MaterialCraft.candidates`). */
function candidates(t: MaterialTarget): string[] {
  switch (t.kind) {
    case "AMMO":
      return ["AMMO", "ANY"];
    case "WEAPON":
      return t.handling ? [`WEAPON_${t.handling}`, "WEAPON", "ANY"] : ["WEAPON", "ANY"];
    case "DOUBLE_WEAPON":
      return t.heads === "ONE" ? ["DOUBLE_ONE_HEAD"] : ["DOUBLE_BOTH", "WEAPON", "ANY"];
    case "ARMOR":
      return t.armorCategory ? [`ARMOR_${t.armorCategory}`, "ARMOR", "ANY"] : ["ARMOR", "ANY"];
    case "SHIELD":
      return ["SHIELD", "ANY"];
    case "OTHER":
      return ["ANY"];
  }
}

/**
 * El material se cobra por libra para ese objeto (mithril o madera oscura en algo que no es armadura ni escudo):
 * hay que decir cuánto material lleva. Con precio fijo, no.
 */
export function materialPerPound(option: MaterialOption | undefined, target: MaterialTarget | null): boolean {
  if (!option || !target) return false;
  const found = candidates(target).find((c) => option.targets.includes(c));
  return found !== undefined && option.perPoundTargets.includes(found);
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
  opts: { manual: boolean; required: boolean; options: MaterialOption[]; kind?: MaterialKind; item?: CodexItem | null },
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
  } else if (opts.item && m.weight.trim() && materialPerPound(option, materialTargetOf(opts.item, m.heads))) {
    if (!isWeight(m.weight)) e.weight = "materialWeightInvalid";
    else if (opts.item.weight !== null && Number(m.weight.trim().replace(",", ".")) > opts.item.weight) e.weight = "materialWeightTooHigh";
  }
  return e;
}

/**
 * Pedido del material; undefined sin material (o si falta el tipo a mano). `kind`: el tipo ya se sabe (en un
 * objeto mágico sale del tipo elegido) y el usuario no lo elige.
 */
export function materialRequest(
  m: MaterialForm,
  opts: { manual: boolean; item: CodexItem | null; kind?: MaterialKind; options?: MaterialOption[] },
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
  } else {
    if (isDoubleWeapon(opts.item)) req.heads = m.heads;
    // Por libra: cuánto pesa la parte de ese material (sin valor, el servidor toma el objeto entero).
    const option = opts.options?.find((o) => o.code === m.code);
    if (opts.item && isWeight(m.weight) && materialPerPound(option, materialTargetOf(opts.item, m.heads))) {
      req.weightLb = m.weight.trim().replace(",", ".");
    }
  }
  return req;
}
