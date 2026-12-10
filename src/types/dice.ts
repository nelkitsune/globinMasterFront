/** Tiradas de dados (Etapa 4). Espejo de los DTO de ar.utn.tup.goblinmaster.dice. */

export type RollVisibility = "PERSONAL" | "PUBLIC" | "SECRET";
export type RollKind = "SINGLE" | "GROUP";

/** Sumando con nombre: "+4 mascota atenta", "-5 distraído". */
export type RollModifier = { label?: string | null; value: number };

/** Parte del desglose que arma el backend. */
export type RollPart = {
  kind: "DICE" | "CONSTANT" | "MODIFIER";
  count: number | null;
  sides: number | null;
  keep: "kh" | "kl" | null;
  keepCount: number | null;
  rolls: number[] | null;
  kept: boolean[] | null;
  value: number;
  label: string | null;
};

export type RollResult = {
  characterId: number | null;
  targetName: string | null;
  /** PNJ que el director no mostró: llega sin nombre ni id. */
  hiddenCharacter: boolean;
  formula: string;
  total: number;
  breakdown: RollPart[];
  attributeMissing: boolean;
};

export type DiceRoll = {
  /** null en las tiradas sin sesión (no se guardan en el backend). */
  id: number | null;
  campaignId: number | null;
  kind: RollKind;
  visibility: RollVisibility;
  label: string | null;
  baseFormula: string;
  attributeName: string | null;
  encounterRound: number | null;
  authorId: number | null;
  authorUsername: string | null;
  createdAt: string;
  results: RollResult[];
  /** Solo en el historial local de la pestaña: clave para las que no tienen id. */
  localKey?: string;
};

export type RollRequest = { formula: string; modifiers?: RollModifier[]; label?: string | null };

export type CampaignRollRequest = RollRequest & {
  characterId?: number | null;
  visibility?: Exclude<RollVisibility, "PERSONAL">;
  inCombat?: boolean;
};

export type GroupTarget = { characterId?: number | null; name?: string | null; modifiers?: RollModifier[] };

export type GroupRollRequest = {
  formula: string;
  label?: string | null;
  attributeName?: string | null;
  visibility?: Exclude<RollVisibility, "PERSONAL">;
  inCombat?: boolean;
  modifiers?: RollModifier[];
  targets: GroupTarget[];
};

export type CampaignRollFilter = "all" | "public" | "secret" | "mine";
