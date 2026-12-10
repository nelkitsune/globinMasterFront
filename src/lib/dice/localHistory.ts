import type { DiceRoll } from "@/types/dice";

/** Historial de las tiradas sin sesión: vive solo en esta pestaña (sessionStorage). */
export const LOCAL_ROLLS_KEY = "gm:tiradas:local";
export const LOCAL_ROLLS_MAX = 50;

const storage = (): Storage | null => (typeof window === "undefined" ? null : window.sessionStorage);

export function readLocalRolls(): DiceRoll[] {
  try {
    const raw = storage()?.getItem(LOCAL_ROLLS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as DiceRoll[]) : [];
  } catch {
    return [];
  }
}

/** Suma la tirada al principio y recorta a las últimas 50. Devuelve la lista nueva. */
export function pushLocalRoll(roll: DiceRoll): DiceRoll[] {
  const entry: DiceRoll = { ...roll, localKey: roll.localKey ?? newLocalKey() };
  const list = [entry, ...readLocalRolls().filter((r) => r.localKey !== entry.localKey)].slice(0, LOCAL_ROLLS_MAX);
  try {
    storage()?.setItem(LOCAL_ROLLS_KEY, JSON.stringify(list));
  } catch {
    // Sin espacio o sin sessionStorage: la tirada igual se muestra.
  }
  return list;
}

/** Al cerrar sesión o al vaciar el historial. */
export function clearLocalRolls() {
  try {
    storage()?.removeItem(LOCAL_ROLLS_KEY);
  } catch {
    // Nada que borrar.
  }
}

export function newLocalKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Clave estable para listas de React. */
export const rollKey = (r: DiceRoll) => (r.id != null ? `id-${r.id}` : `local-${r.localKey}`);
