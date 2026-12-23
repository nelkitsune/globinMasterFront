import type { CraftUsedRule, MagicCraftRequest, MundaneCraftRequest } from "./crafting";
import type { CampaignCalculation, CrafterProfileData, NamedRef, ProjectKind } from "./craftingCampaign";
import type { CraftForm } from "@/lib/crafting/form";
import type { MagicCraftForm } from "@/lib/crafting/magicForm";
import type { MaterialForm } from "@/lib/crafting/materialForm";

/** Herramienta de fabricación sin campaña (Etapa 7): perfiles propios y diseños guardados. */

export interface PersonalProfile {
  id: number;
  name: string;
  data: CrafterProfileData;
  feats: NamedRef[];
  spells: NamedRef[];
  version: number;
  createdAt: string;
  updatedAt: string | null;
}

/** Lo que devuelve el cálculo con sesión: el mismo que en una campaña. */
export type StandaloneCalculation = CampaignCalculation;

/**
 * Estado del asistente para volver a abrirlo. El backend lo guarda sin interpretarlo; el front lo valida al leerlo
 * (un borrador viejo o roto se ignora y el diseño se ve igual). Los venenos y los materiales especiales van en el
 * asistente mundano: `mat` solo con «Hacerlo de un material especial». Los borradores viejos `material` y `poison`
 * los convierte `readDraft` (`lib/crafting/share.ts`).
 */
export type WizardDraft =
  | { wizard: "mundane"; form: CraftForm; mat?: MaterialForm }
  | { wizard: "magic" | "repair"; form: MagicCraftForm };

export type WizardKind = WizardDraft["wizard"];

export interface DesignSummary {
  id: number;
  name: string;
  kind: ProjectKind;
  profileId: number | null;
  profileName: string | null;
  createdAt: string;
  updatedAt: string | null;
  version: number;
}

export interface DesignDetail {
  design: DesignSummary;
  note: string | null;
  request: MundaneCraftRequest | MagicCraftRequest;
  draft: WizardDraft | null;
  calculation: StandaloneCalculation | null;
  /** Por qué ya no se puede calcular (un objeto casero borrado, por ejemplo). */
  calculationError: string | null;
}

export interface DesignBody {
  name: string;
  note?: string | null;
  kind: ProjectKind;
  mundane?: MundaneCraftRequest;
  magic?: MagicCraftRequest;
  draft?: WizardDraft | null;
  profileId?: number | null;
  version?: number;
}

/** Un pedido listo para guardar o compartir: lo que sale del resultado de un asistente. */
export interface CraftOutcome {
  kind: ProjectKind;
  request: MundaneCraftRequest | MagicCraftRequest;
  draft: WizardDraft | null;
  /** Nombre sugerido (el del objeto). */
  suggestedName: string | null;
  /** Reglas usadas, para la hoja impresa (con sus páginas). */
  rules: CraftUsedRule[];
}
