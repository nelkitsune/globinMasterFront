import type { CodexItem, CodexSpell } from "@/types/codex";
import type {
  MagicCraftRequest,
  MagicEffectRequest,
  MagicForm,
  MagicItemType,
  MagicTypeInfo,
  MagicAbility,
  MaterialKind,
  MaterialOption,
  WeaponUse,
} from "@/types/crafting";
import { isMultiplier, parseGp, parseIntIn, type RollMode } from "./form";
import { EMPTY_MATERIAL, materialRequest, validateMaterial, type MaterialForm } from "./materialForm";

export type MagicSource = "library" | "manual";

/** Un efecto del diseñador (Tabla 15-29), tal como lo escribe el usuario. */
export interface EffectDraft {
  row: string;
  value: string;
  casterLevel: string;
  chargesPerDay: string;
  duration: string;
  componentGp: string;
  customFactor: string;
  /**
   * Solo en los efectos de conjuro: de dónde sale el conjuro. Sin valor, a mano (los diseños guardados antes de
   * esto), salvo que haya un conjuro elegido.
   */
  source?: MagicSource;
  spell?: CodexSpell | null;
  spellClass?: string;
  /** A mano: el nombre del conjuro, opcional (solo para la explicación del resultado). */
  spellName?: string;
}

/** El efecto de conjuro toma el conjuro de la biblioteca. */
export const effectFromLibrary = (x: EffectDraft): boolean => x.source === "library" || !!x.spell;

export interface StaffSpellDraft {
  name: string;
  level: string;
  chargesPerUse: string;
  componentGp: string;
  /** Sin valor, a mano (los diseños guardados antes de la Etapa B), salvo que haya un conjuro elegido. */
  source?: MagicSource;
  spell?: CodexSpell | null;
  spellClass?: string;
}

/** Un requisito que no es del libro, con su casilla «Lo cumplo». */
export interface OtherPrereqDraft {
  name: string;
  met: boolean;
}

/** La fila del bastón usa un conjuro de la biblioteca. */
export const staffFromLibrary = (s: StaffSpellDraft): boolean => s.source === "library" || !!s.spell;

/** Un diseño guardado con la cantidad vieja de «otros requisitos que faltan» se abre con esas filas sin marcar. */
export function legacyOtherPrereqs(missing: string | undefined): OtherPrereqDraft[] {
  const n = missing === undefined ? 0 : parseIntIn(missing, 0, 20) ?? 0;
  return Array.from({ length: n }, () => ({ name: "", met: false }));
}

export interface MagicCraftForm {
  type: MagicItemType | "";
  // Poción, pergamino y varita
  spellSource: MagicSource;
  spell: CodexSpell | null;
  spellLevel: string;
  spellClass: string;
  personal: boolean;
  casterLevel: string;
  componentGp: string;
  /** Dotes metamágicas elegidas y nivel con Intensificar conjuro (D-12). */
  metamagic: string[];
  heightenTo: string;
  // Bastón
  staffSpells: StaffSpellDraft[];
  // Arma, armadura y escudo
  baseSource: MagicSource;
  baseItem: CodexItem | null;
  baseItemGp: string;
  enhancement: string;
  abilityIds: number[];
  /** Munición (lote de 50) y arma doble, solo con el precio escrito a mano; de la biblioteca se deducen (D-29). */
  ammunition: boolean;
  doubleWeapon: boolean;
  /** Arma a mano: cuerpo a cuerpo, a distancia o sin indicar (""). */
  weaponRange: "" | WeaponUse;
  secondEnhancement: string;
  secondAbilityIds: number[];
  /** Material especial del objeto base (R-MAT, opcional). */
  material: MaterialForm;
  // Anillo, cetro y maravilloso
  effectsMode: "design" | "published";
  publishedSource: MagicSource;
  publishedItem: CodexItem | null;
  publishedGp: string;
  effects: EffectDraft[];
  slotted: "" | "yes" | "no";
  similar: boolean;
  restriction: string;
  // Mejorar un objeto que ya existe (R-MAG-46)
  upgrade: boolean;
  upgradeFromGp: string;
  // Fabricante
  withCrafter: boolean;
  crafterCl: string;
  hasFeat: boolean;
  hasSpell: boolean;
  hasMetamagic: boolean;
  /** Claves de los requisitos del libro marcados como cumplidos. */
  metPrereqs: string[];
  otherPrereqs: OtherPrereqDraft[];
  skillBonus: string;
  // Condiciones
  rush: boolean;
  adventuring: boolean;
  distracted: boolean;
  rollMode: RollMode;
  d20: string;
  /** Reparar el objeto en vez de crearlo (D-30): sin fabricante, sin prisa ni mejora. */
  repair: boolean;
}

export const EMPTY_EFFECT: EffectDraft = {
  row: "",
  value: "",
  casterLevel: "",
  chargesPerDay: "",
  duration: "",
  componentGp: "",
  customFactor: "",
  source: "library",
  spell: null,
  spellClass: "",
  spellName: "",
};

export const EMPTY_STAFF_SPELL: StaffSpellDraft = {
  name: "", level: "", chargesPerUse: "1", componentGp: "", source: "library", spell: null, spellClass: "",
};

export const EMPTY_MAGIC_FORM: MagicCraftForm = {
  type: "",
  spellSource: "library",
  spell: null,
  spellLevel: "",
  spellClass: "",
  personal: false,
  casterLevel: "",
  componentGp: "",
  metamagic: [],
  heightenTo: "",
  staffSpells: [{ ...EMPTY_STAFF_SPELL }],
  baseSource: "library",
  baseItem: null,
  baseItemGp: "",
  enhancement: "1",
  abilityIds: [],
  ammunition: false,
  doubleWeapon: false,
  weaponRange: "",
  secondEnhancement: "0",
  secondAbilityIds: [],
  material: EMPTY_MATERIAL,
  effectsMode: "design",
  publishedSource: "library",
  publishedItem: null,
  publishedGp: "",
  effects: [{ ...EMPTY_EFFECT }],
  slotted: "",
  similar: false,
  restriction: "NONE",
  upgrade: false,
  upgradeFromGp: "",
  withCrafter: false,
  crafterCl: "",
  hasFeat: true,
  hasSpell: true,
  hasMetamagic: true,
  metPrereqs: [],
  otherPrereqs: [],
  skillBonus: "",
  rush: false,
  adventuring: false,
  distracted: false,
  rollMode: "take10",
  d20: "",
  repair: false,
};

export const MAGIC_STEPS = ["category", "item", "crafter", "conditions", "result"] as const;
export type MagicStepKey = (typeof MAGIC_STEPS)[number];
/** Reparar no evalúa al fabricante: el libro no dice si pide la dote ni una prueba (R-MAG-47). */
export const REPAIR_STEPS: readonly MagicStepKey[] = ["category", "item", "conditions", "result"];

export function magicSteps(repair: boolean): readonly MagicStepKey[] {
  return repair ? REPAIR_STEPS : MAGIC_STEPS;
}

/** Subtipos de munición de la biblioteca (precio por unidad). */
export const AMMO_SUBTYPES = ["arrow", "bolt", "repeatingBolt", "slingBullet"];

export function isAmmunition(f: MagicCraftForm): boolean {
  return f.baseSource === "library" ? AMMO_SUBTYPES.includes(f.baseItem?.subtype?.code ?? "") : f.ammunition;
}

export function isDoubleWeapon(f: MagicCraftForm): boolean {
  return f.baseSource === "library" ? (f.baseItem?.properties ?? []).some((p) => p.code === "dbl") : f.doubleWeapon;
}

const HANDLING_USE: Record<string, WeaponUse> = { light: "MELEE", "1h": "MELEE", "2h": "MELEE", ranged: "RANGED" };

/**
 * Cuerpo a cuerpo o a distancia (R-MAG-39): la munición es a distancia y el arma doble, cuerpo a cuerpo; de la
 * biblioteca sale del manejo del arma y, a mano, de lo que indicó el usuario. Sin dato, null.
 */
export function weaponUseOf(f: MagicCraftForm): WeaponUse | null {
  if (f.type !== "WEAPON") return null;
  if (isAmmunition(f)) return "RANGED";
  if (isDoubleWeapon(f)) return "MELEE";
  if (f.baseSource === "library") return HANDLING_USE[f.baseItem?.handling?.code ?? ""] ?? null;
  return f.weaponRange || null;
}

/** La aptitud va con el arma (sin dato de un lado o del otro, sí). */
export function abilityAllowed(a: MagicAbility, use: WeaponUse | null): boolean {
  return !use || !a.uses || a.uses.includes(use);
}

/** Tipo de objeto para el material: sale del tipo mágico (munición y arma doble incluidas). */
export function materialKindOf(f: MagicCraftForm): MaterialKind | undefined {
  if (f.type === "ARMOR" || f.type === "SHIELD") return f.type;
  if (f.type !== "WEAPON") return undefined;
  return isAmmunition(f) ? "AMMO" : isDoubleWeapon(f) ? "DOUBLE_WEAPON" : "WEAPON";
}

export const HEIGHTEN = "HEIGHTEN_SPELL";

/** Errores por campo; los de un efecto o conjuro del bastón van como `effects.0.value`. */
export type MagicErrors = Record<string, string | undefined>;

/** Lo que el servidor acepta como monto escrito en po: hasta 999.999 po con 2 decimales. */
const MAX_COMPONENT_GP = 999_999;

function amount(text: string): boolean {
  const cp = parseGp(text);
  return cp !== null && cp <= MAX_COMPONENT_GP * 100;
}

function optionalAmount(text: string): boolean {
  return text.trim() === "" || amount(text);
}

/** Multiplicador propio de un efecto (D-21): mayor que 0 y como mucho 100. */
export function isCustomFactor(text: string): boolean {
  if (!isMultiplier(text)) return false;
  const t = text.trim().replace(/\s/g, "");
  const frac = /^(\d+)\/(\d+)$/.exec(t);
  const n = frac ? Number(frac[1]) / Number(frac[2]) : Number(t.replace(",", "."));
  return n <= 100;
}

/**
 * Valida un paso. `type` es la información del tipo elegido (de las opciones del servidor); `materials`, los
 * materiales especiales (para saber qué confirmación pide cada uno). Los errores del material van con el prefijo
 * `material.` y son claves de `crafting.errors.*`.
 */
/**
 * {@code spellRows}: las filas de la Tabla 15-29 que reproducen un conjuro (modo SPELL), donde el conjuro puede
 * salir de la biblioteca.
 */
export function validateMagicStep(step: MagicStepKey, f: MagicCraftForm, type: MagicTypeInfo | undefined, materials: MaterialOption[] = [],
  spellRows: readonly string[] = []): MagicErrors {
  const e: MagicErrors = {};
  if (step === "item") {
    if (!f.type || !type) {
      e.type = "typeRequired";
      return e;
    }
    if (f.casterLevel.trim() !== "" && parseIntIn(f.casterLevel, 1, 20) === null) e.casterLevel = "casterLevel";
    if (type.form === "SPELL") {
      if (f.spellSource === "library") {
        if (!f.spell) e.spell = "spellRequired";
      } else {
        if (parseIntIn(f.spellLevel, 0, 9) === null) e.spellLevel = "spellLevel";
        if (!f.spellClass && f.casterLevel.trim() === "") e.casterLevel = "casterLevelOrClass";
      }
      if (!optionalAmount(f.componentGp)) e.componentGp = "amount";
      if (f.metamagic.includes(HEIGHTEN) && parseIntIn(f.heightenTo, 1, 9) === null) e.heightenTo = "heightenTo";
    }
    if (type.form === "STAFF") {
      if (f.staffSpells.length === 0) e.staffSpells = "staffSpellsRequired";
      f.staffSpells.forEach((s, i) => {
        if (staffFromLibrary(s)) {
          if (!s.spell) e[`staffSpells.${i}.spell`] = "spellRequired";
        } else if (parseIntIn(s.level, 0, 9) === null) e[`staffSpells.${i}.level`] = "spellLevel";
        if (parseIntIn(s.chargesPerUse, 1, 5) === null) e[`staffSpells.${i}.chargesPerUse`] = "chargesPerUse";
        if (!optionalAmount(s.componentGp)) e[`staffSpells.${i}.componentGp`] = "amount";
      });
    }
    if (type.form === "ENHANCEMENT") {
      if (f.baseSource === "library" ? !f.baseItem : !amount(f.baseItemGp)) e.baseItem = "baseItemRequired";
      const enh = parseIntIn(f.enhancement, 0, 5);
      if (enh === null) e.enhancement = "enhancement";
      else if (enh === 0 && f.abilityIds.length === 0) e.enhancement = "enhancementOrAbility";
      else if (enh === 0 && f.abilityIds.length > 0) e.enhancement = "abilityNeedsEnhancement";
      if (type.key === "WEAPON" && isDoubleWeapon(f)) {
        const enh2 = parseIntIn(f.secondEnhancement, 0, 5);
        if (enh2 === null) e.secondEnhancement = "enhancement";
        else if (enh2 === 0 && f.secondAbilityIds.length > 0) e.secondEnhancement = "abilityNeedsEnhancement";
        // Con un extremo mágico alcanza.
        if (e.enhancement === "enhancementOrAbility" && enh2 !== null && enh2 > 0) delete e.enhancement;
      }
      if (!f.repair) {
        const me = validateMaterial(f.material, { manual: f.baseSource === "manual", required: false, options: materials, kind: materialKindOf(f) });
        for (const [k, v] of Object.entries(me)) e[`material.${k}`] = v;
      }
    }
    if (type.form === "EFFECTS") {
      if (f.casterLevel.trim() === "") e.casterLevel = "casterLevelRequired";
      if (f.effectsMode === "published") {
        if (f.publishedSource === "library" ? !f.publishedItem : !amount(f.publishedGp)) e.published = "publishedRequired";
        if (f.publishedSource === "library" && f.publishedItem) delete e.casterLevel;
      } else {
        if (type.slotted === null && f.slotted === "") e.slotted = "slotRequired";
        if (f.effects.length === 0) e.effects = "effectsRequired";
        f.effects.forEach((x, i) => {
          if (!x.row) e[`effects.${i}.row`] = "effectRow";
          if (spellRows.includes(x.row) && effectFromLibrary(x)) {
            if (!x.spell) e[`effects.${i}.spell`] = "spellRequired";
          } else if (parseIntIn(x.value, 0, 40) === null) e[`effects.${i}.value`] = "effectValue";
          if (x.casterLevel.trim() !== "" && parseIntIn(x.casterLevel, 1, 20) === null) e[`effects.${i}.casterLevel`] = "casterLevel";
          if (x.chargesPerDay.trim() !== "" && parseIntIn(x.chargesPerDay, 1, 10) === null) e[`effects.${i}.chargesPerDay`] = "chargesPerDay";
          if (!optionalAmount(x.componentGp)) e[`effects.${i}.componentGp`] = "amount";
          if (x.customFactor.trim() !== "" && !isCustomFactor(x.customFactor)) e[`effects.${i}.customFactor`] = "customFactor";
        });
      }
    }
    if (f.upgrade && !f.repair && !amount(f.upgradeFromGp)) e.upgradeFromGp = "amount";
  }
  if (step === "crafter" && f.withCrafter && !f.repair) {
    if (parseIntIn(f.crafterCl, 1, 20) === null) e.crafterCl = "casterLevel";
    if (parseIntIn(f.skillBonus, -20, 100) === null) e.skillBonus = "skillBonus";
  }
  if (step === "conditions" && f.withCrafter && !f.repair && f.rollMode === "roll" && parseIntIn(f.d20, 1, 20) === null) {
    e.d20 = "d20";
  }
  return e;
}

const hasErrors = (e: MagicErrors) => Object.values(e).some(Boolean);

function int(text: string): number | undefined {
  const t = text.trim();
  return t === "" ? undefined : Number(t);
}

function text(t: string): string | undefined {
  return t.trim() === "" ? undefined : t.trim();
}

/** Arma el pedido. En vista previa devuelve null si falta algo (sin errores a la vista). */
export function buildMagicRequest(
  f: MagicCraftForm,
  type: MagicTypeInfo | undefined,
  opts: { preview?: boolean; materials?: MaterialOption[]; prerequisites?: string[]; spellRows?: readonly string[] } = {},
): MagicCraftRequest | null {
  const steps: MagicStepKey[] = opts.preview ? ["item"] : ["item", "crafter", "conditions"];
  const spellRows = opts.spellRows ?? [];
  for (const s of steps) if (hasErrors(validateMagicStep(s, f, type, opts.materials, spellRows))) return null;
  if (!type || !f.type) return null;
  const req: MagicCraftRequest = { edition: "PF1E", type: f.type, casterLevel: int(f.casterLevel) };
  const form: MagicForm = type.form;
  if (form === "SPELL") {
    if (f.spellSource === "library" && f.spell) {
      req.spellId = f.spell.id;
      if (f.spellClass) req.spellClass = f.spellClass;
    } else {
      req.spellLevel = int(f.spellLevel);
      if (f.spellClass) req.spellClass = f.spellClass;
      req.personalRange = f.personal;
    }
    req.componentGp = text(f.componentGp);
    if (f.metamagic.length > 0) {
      req.metamagic = f.metamagic;
      if (f.metamagic.includes(HEIGHTEN)) req.heightenTo = int(f.heightenTo);
    }
  }
  if (form === "STAFF") {
    req.staffSpells = f.staffSpells.map((s) => (staffFromLibrary(s) && s.spell
      ? {
          spellId: s.spell.id,
          ...(s.spellClass ? { spellClass: s.spellClass } : {}),
          chargesPerUse: int(s.chargesPerUse),
          componentGp: text(s.componentGp),
        }
      : {
          name: text(s.name),
          level: int(s.level),
          chargesPerUse: int(s.chargesPerUse),
          componentGp: text(s.componentGp),
        }));
  }
  if (form === "ENHANCEMENT") {
    if (f.baseSource === "library" && f.baseItem) req.baseItemId = f.baseItem.head.id;
    else req.baseItemCp = parseGp(f.baseItemGp) ?? undefined;
    req.enhancement = int(f.enhancement);
    req.abilityIds = f.abilityIds;
    if (f.type === "WEAPON") {
      if (f.baseSource === "manual" && f.ammunition) req.ammunition = true;
      if (f.baseSource === "manual" && !f.ammunition && !f.doubleWeapon && f.weaponRange) req.weaponUse = f.weaponRange;
      if (isDoubleWeapon(f)) {
        if (f.baseSource === "manual") req.doubleWeapon = true;
        req.secondEnhancement = int(f.secondEnhancement);
        req.secondAbilityIds = f.secondAbilityIds;
      }
    }
    if (!f.repair) {
      const m = materialRequest(f.material, { manual: f.baseSource === "manual", item: f.baseItem, kind: materialKindOf(f) });
      if (m) req.material = m;
    }
  }
  if (form === "EFFECTS") {
    if (f.effectsMode === "published") {
      if (f.publishedSource === "library" && f.publishedItem) req.itemId = f.publishedItem.head.id;
      else req.publishedPriceCp = parseGp(f.publishedGp) ?? undefined;
    } else {
      req.effects = f.effects.map((x): MagicEffectRequest => {
        const spell = spellRows.includes(x.row);
        const lib = spell && effectFromLibrary(x) && !!x.spell;
        const out: MagicEffectRequest = {
          row: x.row,
          // Con un conjuro de la biblioteca, el nivel lo pone el servidor.
          value: lib ? undefined : Number(x.value),
          casterLevel: int(x.casterLevel),
          chargesPerDay: int(x.chargesPerDay),
          duration: text(x.duration),
          componentGp: text(x.componentGp),
          customFactor: text(x.customFactor),
        };
        if (lib && x.spell) {
          out.spellId = x.spell.id;
          if (x.spellClass) out.spellClass = x.spellClass;
        } else if (spell && x.spellName?.trim()) out.spellName = x.spellName.trim();
        return out;
      });
      if (type.slotted === null) req.slotted = f.slotted === "yes";
      req.similar = f.similar;
      req.restriction = f.restriction;
    }
  }
  if (f.repair) {
    req.repair = true;
    req.adventuring = f.adventuring;
    req.distracted = f.distracted;
    return req;
  }
  if (f.upgrade) req.upgradeFromCp = parseGp(f.upgradeFromGp) ?? undefined;
  if (f.withCrafter && !opts.preview) {
    req.crafter = {
      casterLevel: Number(f.crafterCl),
      hasFeat: f.hasFeat,
      hasSpell: f.hasSpell,
      missingPrereqs: f.otherPrereqs.filter((o) => !o.met).length,
      skillBonus: Number(f.skillBonus),
      d20: f.rollMode === "roll" ? Number(f.d20) : undefined,
      hasMetamagic: req.metamagic ? f.hasMetamagic : undefined,
    };
    const book = opts.prerequisites ?? [];
    if (book.length > 0) req.crafter.missingRequirements = book.filter((k) => !f.metPrereqs.includes(k));
  }
  req.rush = f.rush;
  req.adventuring = f.adventuring;
  req.distracted = f.distracted;
  return req;
}
