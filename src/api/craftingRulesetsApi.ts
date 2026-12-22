import { http } from "@/lib/http";
import type {
  CurseRequest,
  CurseResult,
  MagicCraftOptions,
  MagicCraftRequest,
  MagicCraftResult,
  MundaneCraftOptions,
  MundaneCraftRequest,
  MundaneCraftResult,
} from "@/types/crafting";
import type { RulesetDetail, RulesetSummary, ShareCampaign } from "@/types/craftingRulesets";

const base = "/api/crafting/rulesets";
const one = (id: number) => `${base}/${id}`;

/** Conjuntos propios y los que le mandaron a quien pide. */
export const listRulesets = async (): Promise<RulesetSummary[]> => (await http.get<RulesetSummary[]>(base)).data;

export const getRuleset = async (id: number): Promise<RulesetDetail> => (await http.get<RulesetDetail>(one(id))).data;

export const createRuleset = async (body: { name: string; note?: string | null }): Promise<RulesetSummary> =>
  (await http.post<RulesetSummary>(base, body)).data;

export const updateRuleset = async (id: number, body: { name: string; note?: string | null; version: number }) =>
  (await http.put<RulesetSummary>(one(id), body)).data;

export const deleteRuleset = async (id: number, version: number): Promise<void> => {
  await http.delete(one(id), { params: { version } });
};

/** Cambia (REPLACE) o quita (DISABLE) una regla oficial, o edita una agregada (sin `action`). */
export const changeRule = async (
  id: number,
  code: string,
  body: {
    action?: "REPLACE" | "DISABLE";
    params?: Record<string, unknown>;
    name?: string;
    summary?: string | null;
    note?: string | null;
    version: number;
  },
): Promise<RulesetDetail> => (await http.put<RulesetDetail>(`${one(id)}/rules/${encodeURIComponent(code)}`, body)).data;

/** Agrega un material especial (MATERIAL) o una nota (NOTE). */
export const addRule = async (
  id: number,
  body: { kind: string; category?: string; name: string; summary?: string | null; params?: Record<string, unknown>; version: number },
): Promise<RulesetDetail> => (await http.post<RulesetDetail>(`${one(id)}/rules`, body)).data;

/** Vuelve a la regla oficial (o borra una agregada). */
export const revertRule = async (id: number, code: string, version: number): Promise<RulesetDetail> =>
  (await http.delete<RulesetDetail>(`${one(id)}/rules/${encodeURIComponent(code)}`, { params: { version } })).data;

/** Vuelve a todas las reglas oficiales. */
export const resetRuleset = async (id: number, version: number): Promise<RulesetDetail> =>
  (await http.post<RulesetDetail>(`${one(id)}/reset`, { version })).data;

export const listShares = async (id: number): Promise<ShareCampaign[]> =>
  (await http.get<ShareCampaign[]>(`${one(id)}/shares`)).data;

/** Reemplaza a qué jugadores de la campaña se lo manda. */
export const setShares = async (id: number, campaignId: number, userIds: number[]): Promise<ShareCampaign[]> =>
  (await http.put<ShareCampaign[]>(`${one(id)}/shares/${campaignId}`, { userIds })).data;

// ------------------------------------------------------------------ cálculo con el conjunto

export const getRulesetMundaneOptions = async (id: number): Promise<MundaneCraftOptions> =>
  (await http.get<MundaneCraftOptions>(`${one(id)}/mundane/options`)).data;

export const getRulesetMagicOptions = async (id: number): Promise<MagicCraftOptions> =>
  (await http.get<MagicCraftOptions>(`${one(id)}/magic/options`)).data;

export const calculateRulesetMundane = async (id: number, body: MundaneCraftRequest): Promise<MundaneCraftResult> =>
  (await http.post<MundaneCraftResult>(`${one(id)}/calculate/mundane`, body)).data;

export const calculateRulesetMagic = async (id: number, body: MagicCraftRequest): Promise<MagicCraftResult> =>
  (await http.post<MagicCraftResult>(`${one(id)}/calculate/magic`, body)).data;

export const rollRulesetCurse = async (id: number, body: CurseRequest): Promise<CurseResult> =>
  (await http.post<CurseResult>(`${one(id)}/calculate/curse`, body)).data;
