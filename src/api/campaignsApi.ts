import { http } from "@/lib/http";
import type { EditionCode } from "@/types/content";

/** CampaignResponse del backend. */
export type Campaign = {
  id: number;
  name: string;
  description?: string | null;
  active: boolean;
  ownerId: number;
  game_system?: string | null;
  /** Edición de reglas; se fija al crear la campaña. */
  edition?: EditionCode;
  setting?: string | null;
  imageUrl?: string | null;
  joinCode?: string;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  membersCount: number;
  /** Solo en getRecentCampaigns: cuándo la abrió el usuario por última vez. */
  lastOpenedAt?: string | null;
};

export type CampaignFilterStatus = "all" | "active" | "archived";

export type CampaignCreate = {
  name: string;
  description?: string | null;
  game_system?: string | null;
  setting?: string | null;
  /** PF1E si no se indica. Solo se usa al crear. */
  edition?: EditionCode;
};

export type CampaignUpdate = Partial<CampaignCreate> & { active?: boolean };

export type MemberRole = "OWNER" | "PLAYER";

export type MemberResponse = {
  id: number;
  userId: number;
  username: string;
  /** Solo viene para el propio usuario: el backend no comparte los emails de los demás. */
  email?: string | null;
  role: MemberRole;
  joinedAt?: string;
};

const CAMPAIGNS_API = "/api/campaigns";

export const createCampaign = async (data: CampaignCreate): Promise<Campaign> =>
  (await http.post<Campaign>(CAMPAIGNS_API, data)).data;

/** Campañas en las que participa el usuario, con filtro por estado y nombre. */
export const getMyCampaignsFiltered = async (status: CampaignFilterStatus = "all", name?: string): Promise<Campaign[]> => {
  const params: Record<string, string> = { status };
  if (name?.trim()) params.name = name.trim();
  return (await http.get<Campaign[]>(CAMPAIGNS_API, { params })).data;
};

/** Últimas campañas que abrió el usuario (acceso rápido del dashboard). */
export const getRecentCampaigns = async (limit = 4): Promise<Campaign[]> =>
  (await http.get<Campaign[]>(`${CAMPAIGNS_API}/recent`, { params: { limit } })).data;

/** Registra que el usuario abrió la campaña, para "últimas usadas". */
export const markCampaignOpened = async (id: number): Promise<void> => {
  await http.post(`${CAMPAIGNS_API}/${id}/opened`);
};

export const getCampaignById = async (id: number): Promise<Campaign> =>
  (await http.get<Campaign>(`${CAMPAIGNS_API}/${id}`)).data;

export const updateCampaign = async (id: number, data: CampaignUpdate): Promise<Campaign> =>
  (await http.patch<Campaign>(`${CAMPAIGNS_API}/${id}`, data)).data;

/** Archiva la campaña (borrado lógico). */
export const deleteCampaign = async (id: number): Promise<void> => {
  await http.delete(`${CAMPAIGNS_API}/${id}`);
};

export const getCampaignMembers = async (id: number): Promise<MemberResponse[]> =>
  (await http.get<MemberResponse[]>(`${CAMPAIGNS_API}/${id}/members`)).data;

export const removeMemberFromCampaign = async (id: number, userId: number): Promise<void> => {
  await http.delete(`${CAMPAIGNS_API}/${id}/members/${userId}`);
};

export const transferCampaignOwnership = async (id: number, toUserId: number): Promise<void> => {
  await http.post(`${CAMPAIGNS_API}/${id}/transfer-owner`, null, { params: { toUserId } });
};

/** El usuario deja de participar de la campaña (el director primero tiene que cederla). */
export const leaveCampaign = async (id: number): Promise<void> => {
  await http.post(`${CAMPAIGNS_API}/${id}/leave`);
};

/** Código de invitación nuevo; el anterior deja de funcionar. */
export const regenerateJoinCode = async (id: number): Promise<Campaign> =>
  (await http.post<Campaign>(`${CAMPAIGNS_API}/${id}/join-code`)).data;

export const joinCampaignByCode = async (code: string): Promise<Campaign> =>
  (await http.post<Campaign>(`${CAMPAIGNS_API}/join`, { code: code.trim().toUpperCase() })).data;
