import { http } from "@/lib/http";

export type CombatantKind = "PC" | "NPC_ENEMY" | "NPC_ALLY" | "NPC_NEUTRAL";

export type EncounterCombatant = {
  position?: number;
  characterId: number | null;
  name: string;
  kind: CombatantKind;
  hp: number;
  hpMax: number | null;
  initiativeMod: number;
  initiativeRoll: number | null;
  currentTurn: boolean;
  defeated: boolean;
};

export type Encounter = {
  campaignId: number;
  round: number;
  version: number;
  updatedAt: string;
  combatants: EncounterCombatant[];
};

export type EncounterSave = { version: number | null; round: number; combatants: EncounterCombatant[] };

const url = (campaignId: number) => `/api/campaigns/${campaignId}/encounter`;

/** Último combate guardado de la campaña, o null si no hay (204). Solo para el director. */
export const getEncounter = async (campaignId: number): Promise<Encounter | null> => {
  const res = await http.get<Encounter | "">(url(campaignId));
  return res.status === 204 || !res.data ? null : res.data;
};

/** Reemplaza el combate guardado. 409 si `version` no es la última (otro dispositivo lo cambió). */
export const saveEncounter = async (campaignId: number, body: EncounterSave): Promise<Encounter> =>
  (await http.put<Encounter>(url(campaignId), body)).data;

/** "Empezar de cero". */
export const deleteEncounter = async (campaignId: number): Promise<void> => {
  await http.delete(url(campaignId));
};
