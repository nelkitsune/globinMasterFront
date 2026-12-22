import { http } from "@/lib/http";
import type { MagicCraftRequest, MundaneCraftRequest } from "@/types/crafting";
import type { CrafterProfileData, ProjectKind } from "@/types/craftingCampaign";
import type {
  DesignBody,
  DesignDetail,
  DesignSummary,
  PersonalProfile,
  StandaloneCalculation,
} from "@/types/craftingStandalone";

/** Fabricación sin campaña (Etapa 7): perfiles propios, cálculo con perfil y diseños. Todo pide sesión. */

export const listPersonalProfiles = async (): Promise<PersonalProfile[]> =>
  (await http.get<PersonalProfile[]>("/api/crafting/profiles")).data;

export const createPersonalProfile = async (name: string, data: CrafterProfileData): Promise<PersonalProfile> =>
  (await http.post<PersonalProfile>("/api/crafting/profiles", { name, data })).data;

export const updatePersonalProfile = async (
  id: number,
  name: string,
  data: CrafterProfileData,
  version: number,
): Promise<PersonalProfile> => (await http.put<PersonalProfile>(`/api/crafting/profiles/${id}`, { name, data, version })).data;

export const deletePersonalProfile = async (id: number): Promise<void> => {
  await http.delete(`/api/crafting/profiles/${id}`);
};

export const calculateWithProfile = async (body: {
  kind: ProjectKind;
  mundane?: MundaneCraftRequest;
  magic?: MagicCraftRequest;
  profileId?: number | null;
}): Promise<StandaloneCalculation> => (await http.post<StandaloneCalculation>("/api/crafting/calculate", body)).data;

export const listDesigns = async (): Promise<DesignSummary[]> =>
  (await http.get<DesignSummary[]>("/api/crafting/designs")).data;

export const getDesign = async (id: number): Promise<DesignDetail> =>
  (await http.get<DesignDetail>(`/api/crafting/designs/${id}`)).data;

export const createDesign = async (body: DesignBody): Promise<DesignSummary> =>
  (await http.post<DesignSummary>("/api/crafting/designs", body)).data;

export const updateDesign = async (id: number, body: DesignBody): Promise<DesignSummary> =>
  (await http.put<DesignSummary>(`/api/crafting/designs/${id}`, body)).data;

export const deleteDesign = async (id: number): Promise<void> => {
  await http.delete(`/api/crafting/designs/${id}`);
};
