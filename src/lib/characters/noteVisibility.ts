import type { NoteVisibility } from "@/types/characters";

/**
 * Visibilidades que el usuario puede elegir al escribir una nota. Es solo para armar el
 * formulario: el backend vuelve a validar quién escribe qué y filtra lo que cada uno lee.
 * - Director: privada, toda la mesa o con el jugador del personaje (si tiene uno).
 * - Jugador: personal, toda la mesa, solo jugadores o con el director.
 */
export function writableVisibilities(viewerIsDm: boolean, characterHasPlayer: boolean): NoteVisibility[] {
  if (viewerIsDm) return characterHasPlayer ? ["DM_PRIVATE", "SHARED", "PLAYER_DM"] : ["DM_PRIVATE", "SHARED"];
  return ["PERSONAL", "SHARED", "PLAYERS", "PLAYER_DM"];
}

/** La opción más reservada: la que se propone por defecto. */
export const defaultVisibility = (viewerIsDm: boolean): NoteVisibility => (viewerIsDm ? "DM_PRIVATE" : "PERSONAL");

/** Tono del distintivo: lo que no ve toda la mesa se marca. */
export const visibilityTone = (v: NoteVisibility): "neutral" | "moss" | "brass" | "blood" =>
  v === "SHARED" ? "moss" : v === "DM_PRIVATE" || v === "PERSONAL" ? "blood" : "brass";
