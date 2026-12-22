/** Fabricador personalizado (D-44): conjuntos de reglas de un director sobre las oficiales. */

/** OFFICIAL: sin cambios; REPLACED: con otros valores; DISABLED: quitada; ADDED: nueva del conjunto. */
export type RuleChangeState = "OFFICIAL" | "REPLACED" | "DISABLED" | "ADDED";

export interface RulesetSharedIn {
  campaignId: number;
  campaignName: string;
}

export interface RulesetSummary {
  id: number;
  name: string;
  note: string | null;
  /** Lo armó quien pide: lo puede editar. Si no, se lo mandaron (`sharedIn`) y solo lo usa. */
  mine: boolean;
  ownerName: string;
  replaced: number;
  disabled: number;
  added: number;
  version: number;
  createdAt: string;
  updatedAt: string | null;
  sharedIn: RulesetSharedIn[];
}

export interface RulesetRule {
  code: string;
  kind: string;
  category: string;
  appliesTo: string | null;
  state: RuleChangeState;
  name: string;
  summary: string | null;
  /** Por qué la cambió el director (opcional). */
  note: string | null;
  officialVersion: number;
  sources: Array<{ bookCode: string; bookTitle: string; pages: string | null }>;
  /** Valores de la regla oficial (null en una agregada). */
  officialParams: Record<string, unknown> | null;
  /** Valores que valen en el conjunto (null si está quitada). */
  params: Record<string, unknown> | null;
  /** Tiene valores que se pueden cambiar; si no, solo se quita. */
  editable: boolean;
  /** La regla oficial cambió después de que el director la modificó o quitó. */
  officialChanged: boolean;
  changedAt: string | null;
}

export interface RulesetDetail {
  ruleset: RulesetSummary;
  rules: RulesetRule[];
  /** Códigos de las reglas oficiales que el conjunto quita. */
  disabled: string[];
  canEdit: boolean;
  addableKinds: string[];
}

export interface SharePlayer {
  userId: number;
  username: string;
  shared: boolean;
}

export interface ShareCampaign {
  campaignId: number;
  campaignName: string;
  active: boolean;
  players: SharePlayer[];
}

/** El conjunto con el que se calcula una fabricación de campaña (`fixed`: ya empezó, sus reglas no cambian). */
export interface RulesetInfo {
  id: number | null;
  name: string;
  version: number;
  replaced: string[];
  disabled: string[];
  added: string[];
  fixed: boolean;
}
