import { http } from "@/lib/http";
import type { MagicCraftRequest, MundaneCraftRequest } from "@/types/crafting";
import type {
  CampaignCalculation,
  CrafterProfile,
  CrafterProfileData,
  CraftingSettings,
  InventoryEntry,
  PlayerStart,
  ProjectDetail,
  ProjectKind,
  ProjectRequest,
  ProjectStatus,
  ProjectSummary,
  RollMode,
} from "@/types/craftingCampaign";

const base = (campaignId: number) => `/api/campaigns/${campaignId}/crafting`;
const project = (campaignId: number, id: number) => `${base(campaignId)}/projects/${id}`;
const withKey = (key: string) => ({ headers: { "Idempotency-Key": key } });

export const getCraftingSettings = async (campaignId: number): Promise<CraftingSettings> =>
  (await http.get<CraftingSettings>(`${base(campaignId)}/settings`)).data;

export const updateCraftingSettings = async (
  campaignId: number,
  body: { playerStart: PlayerStart; allowTake10: boolean; rollMode: RollMode; version: number },
): Promise<CraftingSettings> => (await http.put<CraftingSettings>(`${base(campaignId)}/settings`, body)).data;

export const updateCraftingSources = async (campaignId: number, codes: string[]): Promise<CraftingSettings> =>
  (await http.put<CraftingSettings>(`${base(campaignId)}/sources`, { codes })).data;

export const listCrafterProfiles = async (campaignId: number): Promise<CrafterProfile[]> =>
  (await http.get<CrafterProfile[]>(`${base(campaignId)}/profiles`)).data;

export const getCrafterProfile = async (campaignId: number, characterId: number): Promise<CrafterProfile> =>
  (await http.get<CrafterProfile>(`${base(campaignId)}/profiles/${characterId}`)).data;

export const updateCrafterProfile = async (
  campaignId: number,
  characterId: number,
  data: CrafterProfileData,
  version: number,
): Promise<CrafterProfile> =>
  (await http.put<CrafterProfile>(`${base(campaignId)}/profiles/${characterId}`, { data, version })).data;

export const verifyCrafterProfile = async (campaignId: number, characterId: number, version: number): Promise<CrafterProfile> =>
  (await http.post<CrafterProfile>(`${base(campaignId)}/profiles/${characterId}/verify`, { version })).data;

export const calculateInCampaign = async (
  campaignId: number,
  body: {
    characterId: number;
    kind: ProjectKind;
    mundane?: MundaneCraftRequest;
    magic?: MagicCraftRequest;
    /** Conjunto de reglas personalizado (null = las oficiales). */
    rulesetId?: number | null;
  },
): Promise<CampaignCalculation> => (await http.post<CampaignCalculation>(`${base(campaignId)}/calculate`, body)).data;

export const listProjects = async (
  campaignId: number,
  filter: { status?: ProjectStatus; characterId?: number } = {},
): Promise<ProjectSummary[]> => (await http.get<ProjectSummary[]>(`${base(campaignId)}/projects`, { params: filter })).data;

export const getProject = async (campaignId: number, id: number): Promise<ProjectDetail> =>
  (await http.get<ProjectDetail>(project(campaignId, id))).data;

export const createProject = async (campaignId: number, body: ProjectRequest): Promise<ProjectDetail> =>
  (await http.post<ProjectDetail>(`${base(campaignId)}/projects`, body)).data;

export const updateProject = async (campaignId: number, id: number, body: ProjectRequest): Promise<ProjectDetail> =>
  (await http.put<ProjectDetail>(project(campaignId, id), body)).data;

export type SimpleStep = "submit" | "approve" | "reject" | "cancel";

export const projectStep = async (campaignId: number, id: number, step: SimpleStep, version: number, note?: string) =>
  (await http.post<ProjectDetail>(`${project(campaignId, id)}/${step}`, { version, note })).data;

/** Empezar: cobra los materiales (o el director los da sin cobrar con `pay: false`). */
export const startProject = async (campaignId: number, id: number, version: number, key: string, pay = true) =>
  (await http.post<ProjectDetail>(`${project(campaignId, id)}/start`, { version, pay }, withKey(key))).data;

export const workOnProject = async (campaignId: number, id: number, version: number, hours: number) =>
  (await http.post<ProjectDetail>(`${project(campaignId, id)}/work`, { version, hours })).data;

/** Una prueba: `d20` anotado, `takeTen`, o ninguno (tira el servidor). */
export const checkProject = async (
  campaignId: number,
  id: number,
  body: { version: number; d20?: number; takeTen?: boolean },
  key: string,
) => (await http.post<ProjectDetail>(`${project(campaignId, id)}/checks`, body, withKey(key))).data;

/** Paga lo que se debe por materiales arruinados. */
export const payProject = async (campaignId: number, id: number, version: number, key: string, pay = true) =>
  (await http.post<ProjectDetail>(`${project(campaignId, id)}/payments`, { version, pay }, withKey(key))).data;

export const listInventory = async (campaignId: number, characterId?: number): Promise<InventoryEntry[]> =>
  (await http.get<InventoryEntry[]>(`${base(campaignId)}/inventory`, { params: characterId ? { characterId } : {} })).data;

export const removeInventoryEntry = async (campaignId: number, entryId: number): Promise<void> => {
  await http.delete(`${base(campaignId)}/inventory/${entryId}`);
};
