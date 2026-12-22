import type { CraftMoney, MagicCraftRequest, MagicCraftResult, MundaneCraftRequest, MundaneCraftResult } from "@/types/crafting";
import type { RulesetInfo } from "@/types/craftingRulesets";

/** Fabricación dentro de una campaña (Etapa 6; `CampaignCraftingDtos`). */

export type PlayerStart = "NEVER" | "WITH_APPROVAL" | "ALWAYS";
export type RollMode = "SERVER" | "MANUAL" | "BOTH";

export interface CraftingSourceBook {
  code: string;
  title: string;
  enabled: boolean;
}

export interface CraftingSettings {
  playerStart: PlayerStart;
  allowTake10: boolean;
  rollMode: RollMode;
  version: number;
  sources: CraftingSourceBook[];
  /** Quien pide es el director. */
  dm: boolean;
}

export const ALIGNMENTS = ["LG", "NG", "CG", "LN", "N", "CN", "LE", "NE", "CE"] as const;
export type Alignment = (typeof ALIGNMENTS)[number];

/** Datos del fabricante: lo que la ficha no tiene estructurado (D-07). Todo es opcional. */
export interface CrafterProfileData {
  casterLevel?: number | null;
  characterLevel?: number | null;
  featIds?: number[] | null;
  spellIds?: number[] | null;
  skillBonuses?: Record<string, number> | null;
  skillRanks?: Record<string, number> | null;
  classLevels?: Record<string, number> | null;
  race?: string | null;
  alignment?: Alignment | null;
  poisonUse?: boolean | null;
}

export interface NamedRef {
  id: number;
  name: string;
}

export interface CrafterProfile {
  characterId: number;
  characterName: string;
  npc: boolean;
  mine: boolean;
  /** false: todavía no se cargó. */
  exists: boolean;
  data: CrafterProfileData | null;
  feats: NamedRef[];
  spells: NamedRef[];
  verified: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
  version: number;
}

export type ConstructionStatus = "MET" | "MISSING" | "UNKNOWN";

export interface ConstructionRequirement {
  position: number;
  kind: "FEAT" | "SPELL" | "ALIGNMENT" | "RACE" | "CLASS" | "SKILL_RANKS" | "CREATOR_LEVEL" | "CL_PER_BONUS" | "OTHER";
  text: string;
  featId: number | null;
  spellId: number | null;
  /** Nombre de la dote o el conjuro enlazado, en el idioma pedido. */
  refName: string | null;
  code: string | null;
  value: number | null;
  /** Mismo grupo = alternativas. */
  anyGroup: number | null;
  status: ConstructionStatus;
  creationFeat: boolean;
}

/** Bloque «CONSTRUCCIÓN» del libro (D-14). `missing`/`unknown`/`hasFeat` solo con un perfil. */
export interface Construction {
  id: number;
  name: string;
  itemType: string;
  page: number;
  aura: string | null;
  casterLevel: number | null;
  slot: string | null;
  costText: string | null;
  costCp: number | null;
  requirementsText: string;
  requirements: ConstructionRequirement[];
  missing: number | null;
  unknown: number | null;
  hasFeat: boolean | null;
}

export type ProjectKind = "MUNDANE" | "MAGIC";

export interface CampaignCalculation {
  kind: ProjectKind;
  mundane: MundaneCraftResult | null;
  magic: MagicCraftResult | null;
  construction: Construction | null;
  profileUsed: boolean;
  profileVerified: boolean;
  charge: CraftMoney;
}

export type ProjectStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "CURSED"
  | "REJECTED"
  | "CANCELLED";

export const ACTIVE_STATUSES: ProjectStatus[] = ["DRAFT", "PENDING_APPROVAL", "APPROVED", "IN_PROGRESS", "REJECTED"];

export interface ProjectSummary {
  id: number;
  characterId: number;
  characterName: string;
  kind: ProjectKind;
  name: string;
  status: ProjectStatus;
  itemId: number | null;
  progressUnits: number;
  targetUnits: number;
  /** SEVENTH_CP: séptimos de pieza de cobre (Artesanía); MINUTE: minutos de trabajo (objeto mágico). */
  unit: "SEVENTH_CP" | "MINUTE";
  paid: CraftMoney;
  owed: CraftMoney;
  createdBy: string;
  mine: boolean;
  createdAt: string;
  updatedAt: string | null;
  version: number;
  /** Conjunto de reglas personalizado con el que se calcula (null = las oficiales). */
  rulesetName: string | null;
}

export type EventType =
  | "CREATED"
  | "UPDATED"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "STARTED"
  | "CHECK"
  | "WORK"
  | "PAYMENT"
  | "COMPLETED"
  | "FAILED"
  | "CURSED"
  | "CANCELLED";

export interface ProjectEvent {
  id: number;
  type: EventType;
  actor: string;
  createdAt: string;
  data: Record<string, unknown> | null;
  walletMovementId: number | null;
}

export interface ProjectActions {
  edit: boolean;
  submit: boolean;
  approve: boolean;
  reject: boolean;
  start: boolean;
  check: boolean;
  work: boolean;
  pay: boolean;
  cancel: boolean;
}

export interface ComponentProgress {
  key: string;
  label: string;
  progressUnits: number;
  targetUnits: number;
}

export interface ProjectDetail {
  project: ProjectSummary;
  request: MundaneCraftRequest | MagicCraftRequest | null;
  result: CampaignCalculation | null;
  components: ComponentProgress[];
  events: ProjectEvent[];
  actions: ProjectActions;
  construction: Construction | null;
  /** Conjunto de reglas personalizado de la fabricación (null = las oficiales). */
  ruleset: RulesetInfo | null;
}

export interface ProjectRequest {
  characterId: number;
  kind: ProjectKind;
  name: string;
  mundane?: MundaneCraftRequest;
  magic?: MagicCraftRequest;
  version?: number;
  /** Conjunto de reglas personalizado (null o sin el campo = las oficiales). */
  rulesetId?: number | null;
}

export interface InventoryEntry {
  id: number;
  characterId: number;
  characterName: string;
  itemId: number | null;
  name: string;
  quantity: number;
  notes: string | null;
  projectId: number | null;
  createdAt: string;
}
