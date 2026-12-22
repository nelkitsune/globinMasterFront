import { http } from "@/lib/http";
import { Feat } from "@/api/featsApi";
import { Spell } from "@/api/spellsApi";
import { RuleResponse } from "@/types/rules";
import type { CodexItem } from "@/types/codex";

export type CampaignHomebrewResponse = {
    spells: Spell[];
    feats: Feat[];
    rules: RuleResponse[];
    /** Objetos caseros habilitados (tarjetas, como las del Codex). */
    items: CodexItem[];
};

const CAMPAIGNS_API = "/api/campaigns";

export const getCampaignHomebrew = async (
    campaignId: number
): Promise<CampaignHomebrewResponse> => {
    const response = await http.get<CampaignHomebrewResponse>(
        `${CAMPAIGNS_API}/${campaignId}/homebrew`
    );
    return response.data;
};

export const addCampaignHomebrewSpell = async (
    campaignId: number,
    spellId: number
): Promise<void> => {
    await http.post(
        `${CAMPAIGNS_API}/${campaignId}/homebrew/spells/${spellId}`
    );
};

export const removeCampaignHomebrewSpell = async (
    campaignId: number,
    spellId: number
): Promise<void> => {
    await http.delete(
        `${CAMPAIGNS_API}/${campaignId}/homebrew/spells/${spellId}`
    );
};

export const addCampaignHomebrewFeat = async (
    campaignId: number,
    featId: number
): Promise<void> => {
    await http.post(
        `${CAMPAIGNS_API}/${campaignId}/homebrew/feats/${featId}`
    );
};

export const removeCampaignHomebrewFeat = async (
    campaignId: number,
    featId: number
): Promise<void> => {
    await http.delete(
        `${CAMPAIGNS_API}/${campaignId}/homebrew/feats/${featId}`
    );
};

export const addCampaignHomebrewRule = async (
    campaignId: number,
    ruleId: number
): Promise<void> => {
    await http.post(
        `${CAMPAIGNS_API}/${campaignId}/homebrew/rules/${ruleId}`
    );
};

export const removeCampaignHomebrewRule = async (
    campaignId: number,
    ruleId: number
): Promise<void> => {
    await http.delete(
        `${CAMPAIGNS_API}/${campaignId}/homebrew/rules/${ruleId}`
    );
};

export const addCampaignHomebrewItem = async (campaignId: number, itemId: number): Promise<void> => {
    await http.post(`${CAMPAIGNS_API}/${campaignId}/homebrew/items/${itemId}`);
};

export const removeCampaignHomebrewItem = async (campaignId: number, itemId: number): Promise<void> => {
    await http.delete(`${CAMPAIGNS_API}/${campaignId}/homebrew/items/${itemId}`);
};
