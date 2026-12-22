import type { CodexItem } from "@/types/codex";
import type { CraftPeriod, CraftTools, MundaneCraftRequest } from "@/types/crafting";

/** Pasos del asistente de venenos (R-VEN): no tiene opciones de objeto (ni gran calidad ni tamaño); sí cantidad de dosis. */
export const POISON_STEPS = ["category", "poison", "crafter", "conditions", "result"] as const;
export type PoisonStep = (typeof POISON_STEPS)[number];

export interface PoisonForm {
  item: CodexItem | null;
  /** Dosis que se fabrican a la vez. */
  quantity: string;
  skillBonus: string;
  tools: CraftTools;
  alchemyLab: boolean;
  poisonUse: boolean;
  period: CraftPeriod;
  raiseDc: boolean;
  rollMode: "take10" | "roll";
  d20: string;
  /** Progreso en po (dote de alquimia, no cargada). */
  progressInGold: boolean;
}

export const EMPTY_POISON: PoisonForm = {
  item: null,
  quantity: "1",
  skillBonus: "",
  tools: "NORMAL",
  alchemyLab: false,
  poisonUse: false,
  period: "WEEK",
  raiseDc: false,
  rollMode: "take10",
  d20: "",
  progressInGold: false,
};

const MAX_QUANTITY = 10_000;

export type PoisonErrors = Partial<Record<keyof PoisonForm, string>>;

const INT = /^-?\d+$/;

/** Valida lo que se escribe en cada paso; la regla la aplica el servidor. Devuelve claves de `crafting.errors`. */
export function validatePoisonStep(step: PoisonStep, f: PoisonForm): PoisonErrors {
  const e: PoisonErrors = {};
  if (step === "poison" && !f.item) e.item = "poisonRequired";
  if (step === "poison" && parseQuantity(f.quantity) === null) e.quantity = "quantityInvalid";
  if (step === "crafter") {
    if (!INT.test(f.skillBonus.trim()) || Math.abs(Number(f.skillBonus)) > 200) e.skillBonus = "skillBonusInvalid";
  }
  if (step === "conditions" && f.rollMode === "roll") {
    const d = Number(f.d20);
    if (!INT.test(f.d20.trim()) || d < 1 || d > 20) e.d20 = "d20Invalid";
  }
  return e;
}

/** Pedido al cálculo mundano (el servidor reconoce el veneno por el objeto). Sin objeto o bonificador, null. */
export function buildPoisonRequest(f: PoisonForm, { preview = false } = {}): MundaneCraftRequest | null {
  if (!f.item) return null;
  const bonus = INT.test(f.skillBonus.trim()) ? Number(f.skillBonus) : preview ? 0 : null;
  if (bonus === null) return null;
  const d20 = f.rollMode === "roll" && INT.test(f.d20.trim()) ? Number(f.d20) : undefined;
  const quantity = parseQuantity(f.quantity) ?? 1;
  return {
    edition: "PF1E",
    itemId: f.item.head.id,
    skillBonus: bonus,
    tools: f.tools,
    alchemyLab: f.alchemyLab,
    poisonUse: f.poisonUse,
    period: f.period,
    raiseDc: f.raiseDc,
    ...(quantity !== 1 ? { quantity } : {}),
    ...(f.progressInGold ? { progressInGold: true } : {}),
    ...(d20 !== undefined ? { d20 } : {}),
  };
}

function parseQuantity(text: string): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= MAX_QUANTITY ? n : null;
}
