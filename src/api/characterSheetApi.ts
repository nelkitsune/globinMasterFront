import { http } from "@/lib/http";
import type {
    AttributeRequest,
    CharacterAttribute,
    CharacterNote,
    CharacterSheet,
    NoteRequest,
} from "@/types/characters";

/** Ficha, atributos y notas de un personaje dentro de una campaña. Los permisos los resuelve el backend. */
const base = (campaignId: number, characterId: number) => `/api/campaigns/${campaignId}/characters/${characterId}`;

export async function getCharacterSheet(campaignId: number, characterId: number): Promise<CharacterSheet> {
    return (await http.get<CharacterSheet>(base(campaignId, characterId))).data;
}

/** Solo el director: muestra u oculta el PNJ a los jugadores. */
export async function setCharacterVisibility(campaignId: number, characterId: number, visibleToPlayers: boolean): Promise<void> {
    await http.patch(`${base(campaignId, characterId)}/visibility`, { visibleToPlayers });
}

export async function addAttribute(campaignId: number, characterId: number, req: AttributeRequest): Promise<CharacterAttribute> {
    return (await http.post<CharacterAttribute>(`${base(campaignId, characterId)}/attributes`, req)).data;
}

export async function updateAttribute(campaignId: number, characterId: number, id: number, req: AttributeRequest): Promise<CharacterAttribute> {
    return (await http.patch<CharacterAttribute>(`${base(campaignId, characterId)}/attributes/${id}`, req)).data;
}

export async function deleteAttribute(campaignId: number, characterId: number, id: number): Promise<void> {
    await http.delete(`${base(campaignId, characterId)}/attributes/${id}`);
}

export async function listNotes(campaignId: number, characterId: number): Promise<CharacterNote[]> {
    return (await http.get<CharacterNote[]>(`${base(campaignId, characterId)}/notes`)).data;
}

export async function addNote(campaignId: number, characterId: number, req: NoteRequest): Promise<CharacterNote> {
    return (await http.post<CharacterNote>(`${base(campaignId, characterId)}/notes`, req)).data;
}

export async function updateNote(campaignId: number, characterId: number, id: number, req: NoteRequest): Promise<CharacterNote> {
    return (await http.patch<CharacterNote>(`${base(campaignId, characterId)}/notes/${id}`, req)).data;
}

export async function deleteNote(campaignId: number, characterId: number, id: number): Promise<void> {
    await http.delete(`${base(campaignId, characterId)}/notes/${id}`);
}
