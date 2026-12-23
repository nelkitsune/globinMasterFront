import type { CodexItem } from "@/types/codex";
import type {
  CraftMasterwork,
  CraftMasterworkTool,
  CraftPeriod,
  CraftRowInfo,
  CraftTools,
  MundaneCraftRequest,
} from "@/types/crafting";

/**
 * Estado del asistente de objetos mundanos y su conversión al pedido de la API. El front no calcula
 * nada de las reglas: solo valida lo que escribe el usuario y arma el pedido; el resultado es del servidor.
 */
export type CraftSource = "library" | "manual";
export type CraftBow = "COMPOSITE_SHORT" | "COMPOSITE_LONG";
export type RollMode = "take10" | "roll";

export interface CraftForm {
  source: CraftSource;
  item: CodexItem | null;
  /** Fila de la Tabla 4-4: a mano, o la complejidad de un objeto común de la biblioteca. */
  dcRow: string;
  /** Precio en po, como lo escribe el usuario ("15", "2,5"). */
  price: string;
  quantity: string;
  armorBonus: string;
  bow: CraftBow;
  strength: string;
  /** Con un objeto de la biblioteca: si lleva gran calidad (el tipo lo deduce el servidor). */
  masterwork: boolean;
  /** A mano: qué tipo de gran calidad. */
  masterworkKind: CraftMasterwork;
  /** A mano, herramienta de gran calidad: cuánto cuesta de más, en po (R-MUN-34). */
  masterworkPrice: string;
  /** Lleva un material especial (los datos del material van aparte, en `MaterialForm`). */
  withMaterial: boolean;
  /** Veneno (R-VEN-04): el fabricante tiene «uso de venenos». */
  poisonUse: boolean;
  size: string;
  humanoid: boolean;
  /** Multiplicador de un arma de un tamaño que el libro no da (D-10), como lo escribe el usuario. */
  sizeMultiplier: string;
  repair: boolean;
  skillBonus: string;
  tools: CraftTools;
  alchemyLab: boolean;
  raiseDc: boolean;
  period: CraftPeriod;
  rollMode: RollMode;
  d20: string;
  /** Progreso en po (dote de alquimia, no cargada); solo se ofrece en Artesanía (alquimia). */
  progressInGold: boolean;
}

export const EMPTY_FORM: CraftForm = {
  source: "library",
  item: null,
  dcRow: "",
  price: "",
  quantity: "1",
  armorBonus: "",
  bow: "COMPOSITE_LONG",
  strength: "0",
  masterwork: false,
  masterworkKind: "NONE",
  masterworkPrice: "",
  withMaterial: false,
  poisonUse: false,
  size: "MEDIUM",
  humanoid: true,
  sizeMultiplier: "",
  repair: false,
  skillBonus: "",
  tools: "NORMAL",
  alchemyLab: false,
  raiseDc: false,
  period: "WEEK",
  rollMode: "take10",
  d20: "",
  progressInGold: false,
};

/** Habilidad de la Tabla 4-4 en la que tiene sentido el progreso en po. */
export const ALCHEMY_SKILL = "craft.alchemy";

/** Filas cuya CD suma el bonificador a la CA. */
export const ARMOR_ROW = "armorOrShield";
/** Filas de arcos compuestos (la de Fuerza suma 2 × puntuación). */
export const COMPOSITE_ROWS = ["compositeBow", "compositeBowStrength"];
/** Categorías que la Tabla 4-4 clasifica sola; el resto se elige por complejidad. */
const AUTO_CATEGORIES = ["WEAPON", "ARMOR", "SHIELD"];
/** Categorías de la biblioteca que se pueden fabricar con Artesanía. */
export const CRAFTABLE_CATEGORIES = ["WEAPON", "ARMOR", "SHIELD", "GEAR", "CONSUMABLE"];

export const MAX_PRICE_GP = 10_000_000_000;

/** Monto en po → piezas de cobre. Acepta coma o punto y hasta 2 decimales; null si no es válido. */
export function parseGp(text: string): number | null {
  const t = text.trim().replace(/\s/g, "");
  if (!/^\d+([.,]\d{1,2})?$/.test(t)) return null;
  const [int, dec = ""] = t.split(/[.,]/);
  const cp = Number(int) * 100 + Number(dec.padEnd(2, "0"));
  return Number.isSafeInteger(cp) && cp <= MAX_PRICE_GP * 100 ? cp : null;
}

/** Multiplicador escrito por el usuario: entero, con hasta 2 decimales o fracción (mismo formato que el servidor). */
export function isMultiplier(text: string): boolean {
  const t = text.trim().replace(/\s/g, "");
  const frac = /^(\d{1,6})\/(\d{1,6})$/.exec(t);
  if (frac) return Number(frac[1]) > 0 && Number(frac[2]) > 0 && Number(frac[1]) / Number(frac[2]) <= 1000;
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(t)) return false;
  const n = Number(t.replace(",", "."));
  return n > 0 && n <= 1000;
}

/** Entero en un rango; null si no es válido. */
export function parseIntIn(text: string, min: number, max: number): number | null {
  const t = text.trim();
  if (!/^[+-]?\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= min && n <= max ? n : null;
}

/** Un veneno de la biblioteca (Tabla 16-2): se fabrica con Artesanía (alquimia) y su CD de Fortaleza (R-VEN). */
export function isPoison(item: CodexItem | null): boolean {
  return item !== null && item.subtype?.code === "poison";
}

/** El formulario es de un veneno: no tiene gran calidad, tamaño, material ni reparación. */
export function isPoisonForm(form: CraftForm): boolean {
  return form.source === "library" && isPoison(form.item);
}

/** Un objeto de la biblioteca necesita que el usuario elija la complejidad (la tabla no lo nombra). */
export function needsComplexity(item: CodexItem | null): boolean {
  return item !== null && !AUTO_CATEGORIES.includes(item.category) && !isPoison(item);
}

/** La fila a mano elegida, con sus datos (qué gran calidad admite, si se repara). */
function manualRow(form: CraftForm, rows: CraftRowInfo[]): CraftRowInfo | undefined {
  return form.source === "manual" ? rows.find((r) => r.key === form.dcRow) : undefined;
}

/**
 * Tipos de gran calidad que se ofrecen a mano (R-MUN-18: armas, armaduras, escudos y herramientas), según la fila
 * elegida y lo que el servidor tiene cargado (`available`). Vacío en alquimia y trampas.
 */
export function masterworkKindsFor(form: CraftForm, rows: CraftRowInfo[], available: string[]): CraftMasterwork[] {
  const row = manualRow(form, rows);
  return row ? row.masterwork.filter((k) => available.includes(k)) : [];
}

/**
 * El objeto admite gran calidad. Biblioteca: armas, armaduras y escudos, y las herramientas que tienen versión de
 * gran calidad (`tool`, lo dice el servidor en la vista previa). A mano: si la fila admite algún tipo.
 */
export function allowsMasterwork(form: CraftForm, ctx: { rows?: CraftRowInfo[]; tool?: CraftMasterworkTool | null; available?: string[] } = {}): boolean {
  if (form.source === "library") {
    if (!form.item || isPoison(form.item)) return false;
    return AUTO_CATEGORIES.includes(form.item.category) || Boolean(ctx.tool);
  }
  return masterworkKindsFor(form, ctx.rows ?? [], ctx.available ?? []).length > 0;
}

/** Se puede reparar: no lo que se gasta al usarse (consumibles, alquimia, venenos). */
export function allowsRepair(form: CraftForm, rows: CraftRowInfo[] = []): boolean {
  if (form.source === "library") return form.item !== null && form.item.category !== "CONSUMABLE" && !isPoison(form.item);
  return manualRow(form, rows)?.repairable ?? false;
}

/** Fila de la tabla que corresponde al formulario, si ya se sabe (a mano siempre; con objeto, la que devolvió el servidor). */
export function rowOf(form: CraftForm, serverRow: string | null | undefined): string | null {
  if (form.source === "manual") return form.dcRow || null;
  return serverRow ?? null;
}

export type StepErrors = Partial<Record<keyof CraftForm, string>>;

/** Pasos del asistente de mundanos (0 = categoría, 5 = resultado). */
export const STEPS = ["category", "item", "options", "crafter", "conditions", "result"] as const;
export type StepKey = (typeof STEPS)[number];

/**
 * Errores del paso. Los valores son claves de `crafting.errors.*`. `serverRow`: la fila que ya
 * resolvió el servidor para el objeto de la biblioteca (para saber si es una armadura o un arco).
 */
export function validateStep(step: StepKey, form: CraftForm, serverRow?: string | null): StepErrors {
  const e: StepErrors = {};
  const row = rowOf(form, serverRow);
  if (step === "item") {
    if (form.source === "library") {
      if (!form.item) e.item = "itemRequired";
      else if (needsComplexity(form.item) && !form.dcRow) e.dcRow = "complexityRequired";
    } else {
      if (!form.dcRow) e.dcRow = "rowRequired";
      if (parseGp(form.price) === null) e.price = "priceInvalid";
      if (form.dcRow === ARMOR_ROW && parseIntIn(form.armorBonus, 0, 50) === null) e.armorBonus = "armorBonusInvalid";
    }
  }
  if (step === "options") {
    if (parseIntIn(form.quantity, 1, 10_000) === null) e.quantity = "quantityInvalid";
    if (isPoisonForm(form)) return e;
    if (form.source === "manual" && form.masterworkKind === "TOOL" && (parseGp(form.masterworkPrice) ?? 0) <= 0) {
      e.masterworkPrice = "masterworkPriceInvalid";
    }
    if (row !== null && COMPOSITE_ROWS.includes(row) && parseIntIn(form.strength, 0, 10) === null) e.strength = "strengthInvalid";
    if (form.size !== "MEDIUM" && form.sizeMultiplier.trim() && !isMultiplier(form.sizeMultiplier)) e.sizeMultiplier = "sizeMultiplierInvalid";
  }
  if (step === "crafter") {
    if (parseIntIn(form.skillBonus, -200, 200) === null) e.skillBonus = "skillBonusInvalid";
  }
  if (step === "conditions") {
    if (form.rollMode === "roll" && parseIntIn(form.d20, 1, 20) === null) e.d20 = "d20Invalid";
  }
  return e;
}

/**
 * Pedido para la API. `preview`: para la vista previa de los primeros pasos (bonificador 0 si todavía
 * no se escribió). Devuelve null si falta algo para poder pedirlo.
 */
export function buildRequest(form: CraftForm, opts: { preview?: boolean } = {}): MundaneCraftRequest | null {
  const req: MundaneCraftRequest = { edition: "PF1E" };
  const poison = isPoisonForm(form);
  if (form.source === "library") {
    if (!form.item) return null;
    req.itemId = form.item.head.id;
    if (form.dcRow && !poison) req.dcRow = form.dcRow;
    // El tipo de gran calidad (arma, armadura, herramienta…) lo deduce el servidor del objeto.
    const masterworkable = AUTO_CATEGORIES.includes(form.item.category) || form.item.subtype?.code === "tool";
    if (form.masterwork && !poison && masterworkable) req.masterwork = "WEAPON";
  } else {
    const cp = parseGp(form.price);
    if (!form.dcRow || cp === null) return null;
    req.dcRow = form.dcRow;
    req.unitPriceCp = cp;
    if (form.dcRow === ARMOR_ROW) {
      const ac = parseIntIn(form.armorBonus, 0, 50);
      if (ac === null) return null;
      req.armorBonus = ac;
    }
    if (COMPOSITE_ROWS.includes(form.dcRow)) req.bow = form.bow;
    if (form.masterworkKind !== "NONE") req.masterwork = form.masterworkKind;
    if (form.masterworkKind === "TOOL") {
      const extra = parseGp(form.masterworkPrice);
      if (extra !== null && extra > 0) req.masterworkPriceCp = extra;
      else if (!opts.preview) return null;
      else delete req.masterwork;
    }
  }
  req.quantity = parseIntIn(form.quantity, 1, 10_000) ?? 1;
  if (poison) {
    if (form.poisonUse) req.poisonUse = true;
  } else {
    const strength = parseIntIn(form.strength, 0, 10);
    if (strength) req.strength = strength;
    if (form.size !== "MEDIUM") req.size = form.size;
    if (!form.humanoid) req.humanoid = false;
    if (form.size !== "MEDIUM" && isMultiplier(form.sizeMultiplier)) req.sizeMultiplier = form.sizeMultiplier.trim();
    if (form.repair) req.repair = true;
  }
  const bonus = parseIntIn(form.skillBonus, -200, 200);
  if (bonus === null && !opts.preview) return null;
  req.skillBonus = bonus ?? 0;
  if (form.tools !== "NORMAL") req.tools = form.tools;
  if (form.alchemyLab) req.alchemyLab = true;
  if (form.raiseDc) req.raiseDc = true;
  if (form.period !== "WEEK") req.period = form.period;
  if (form.progressInGold) req.progressInGold = true;
  if (form.rollMode === "roll") {
    const d20 = parseIntIn(form.d20, 1, 20);
    if (d20 === null && !opts.preview) return null;
    if (d20 !== null) req.d20 = d20;
  }
  return req;
}

/** num/den en decimal, con hasta 2 decimales en el idioma de la interfaz. */
export function formatFraction(num: number, den: number, locale: string): string {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-AR", { maximumFractionDigits: 2 }).format(num / den);
}
