import { http } from "@/lib/http";
import type { CampaignRollFilter, CampaignRollRequest, DiceRoll, GroupRollRequest, RollRequest } from "@/types/dice";

export const ROLL_PAGE_SIZE = 20;

/** Tirada general. Sin sesión el backend la calcula y no la guarda (id null). */
export const rollGeneral = async (body: RollRequest): Promise<DiceRoll> =>
  (await http.post<DiceRoll>("/api/dice/roll", body)).data;

/** Historial general del usuario, del más nuevo al más viejo. */
export const listPersonalRolls = async (before?: number | null): Promise<DiceRoll[]> =>
  (await http.get<DiceRoll[]>("/api/dice/rolls", { params: { limit: ROLL_PAGE_SIZE, before: before ?? undefined } })).data;

export const clearPersonalRolls = async (): Promise<void> => {
  await http.delete("/api/dice/rolls");
};

const campaignUrl = (campaignId: number) => `/api/campaigns/${campaignId}/rolls`;

export const rollInCampaign = async (campaignId: number, body: CampaignRollRequest): Promise<DiceRoll> =>
  (await http.post<DiceRoll>(campaignUrl(campaignId), body)).data;

/** Tirada grupal: solo el director. */
export const rollGroup = async (campaignId: number, body: GroupRollRequest): Promise<DiceRoll> =>
  (await http.post<DiceRoll>(`${campaignUrl(campaignId)}/group`, body)).data;

/** Historial de la campaña. El backend ya filtra lo que el usuario puede ver (las secretas, solo el director). */
export const listCampaignRolls = async (
  campaignId: number,
  filter: CampaignRollFilter = "all",
  before?: number | null
): Promise<DiceRoll[]> =>
  (await http.get<DiceRoll[]>(campaignUrl(campaignId), { params: { filter, limit: ROLL_PAGE_SIZE, before: before ?? undefined } })).data;
