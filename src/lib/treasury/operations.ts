import type { CoinsInput, Denomination, MovementRequest, TreasurySummary, Wallet } from "@/types/treasury";
import { cleanInput, hasAmount, hasAmountErrors } from "./coins";

/**
 * Operaciones que ofrece la interfaz, vistas desde un monedero. El backend valida todo otra vez:
 * esto solo evita mostrar opciones que van a fallar.
 */
export type OperationMode =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "EXCHANGE"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "ADJUST_ADD"
  | "ADJUST_REMOVE"
  /** Robo del director: tiene su propio diálogo (`TheftDialog`). */
  | "THEFT";

export type WalletOption = { walletId: number; label: string };

const usable = (w: Wallet) => !w.frozen && w.active;

const label = (w: Wallet) => (w.kind === "CHARACTER" ? w.characterName : w.name) ?? "";

/** Destinos de una transferencia que sale de `w`. */
export function transferTargets(w: Wallet, s: TreasurySummary): WalletOption[] {
  if (!w.canTransferOut) return [];
  return s.transferTargets
    .filter((t) => t.walletId !== w.id)
    // Un jugador que saca de un fondo solo puede mandarlo a un personaje suyo.
    .filter((t) => s.viewerIsDm || w.kind === "CHARACTER" || (t.mine && t.kind === "CHARACTER"))
    .map((t) => ({ walletId: t.walletId, label: t.label }));
}

/** Orígenes de una transferencia que entra en `w`. */
export function transferSources(w: Wallet, s: TreasurySummary): WalletOption[] {
  if (s.readOnly || !usable(w)) return [];
  const all = [...s.characterWallets, ...s.entityWallets].filter((x) => x.id !== w.id && usable(x));
  let sources: Wallet[];
  if (s.viewerIsDm) sources = all;
  else if (w.kind === "ENTITY" && w.canDepositFromMine) sources = all.filter((x) => x.mine);
  else if (w.mine) sources = all.filter((x) => x.kind === "ENTITY" && x.canWithdrawToMine);
  else sources = [];
  return sources.map((x) => ({ walletId: x.id, label: label(x) }));
}

export function availableModes(w: Wallet, s: TreasurySummary): OperationMode[] {
  if (s.readOnly || !usable(w)) return [];
  const modes: OperationMode[] = [];
  if (w.canOperate) modes.push("DEPOSIT", "WITHDRAWAL", "EXCHANGE");
  if (transferTargets(w, s).length > 0) modes.push("TRANSFER_OUT");
  if (transferSources(w, s).length > 0) modes.push("TRANSFER_IN");
  if (s.viewerIsDm) modes.push("ADJUST_ADD", "ADJUST_REMOVE");
  // El robo, solo el director, a un personaje con monedas.
  if (s.viewerIsDm && w.kind === "CHARACTER" && w.balance && w.balance.totalCp > 0) modes.push("THEFT");
  return modes;
}

/** Destinos posibles del dinero robado: primero los PNJ, después los fondos y los demás personajes. */
export function theftTargets(w: Wallet, s: TreasurySummary): WalletOption[] {
  const others = [...s.characterWallets, ...s.entityWallets].filter((x) => x.id !== w.id && usable(x));
  const rank = (x: Wallet) => (x.kind === "CHARACTER" && x.npc ? 0 : x.kind === "ENTITY" ? 1 : 2);
  return others
    .sort((a, b) => rank(a) - rank(b))
    .map((x) => ({ walletId: x.id, label: label(x) }));
}

/** El pedido de un robo, o null si falta algo. `roll`: la CD y el resultado como texto (vacíos sin tirada). */
export function buildTheftRequest(
  walletId: number,
  f: { coins: CoinsInput; targetWalletId: number | null; description: string; roll: { dc: string; result: string } | null }
): MovementRequest | null {
  if (!hasAmount(f.coins) || hasAmountErrors(f.coins)) return null;
  let perception: MovementRequest["perception"];
  if (f.roll) {
    const dc = rollValue(f.roll.dc);
    const result = rollValue(f.roll.result);
    if (dc == null || result == null) return null;
    perception = { dc, result };
  }
  return {
    type: "THEFT",
    sourceWalletId: walletId,
    targetWalletId: f.targetWalletId ?? undefined,
    coins: cleanInput(f.coins),
    description: f.description.trim() || undefined,
    perception,
  };
}

/** Un número de una tirada: entero de 0 a 999. */
export function rollValue(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,3}$/.test(t)) return null;
  return Number(t);
}

export type OperationForm = {
  mode: OperationMode;
  coins: CoinsInput;
  /** El otro monedero de una transferencia. */
  otherWalletId: number | null;
  exchangeFrom: Denomination;
  exchangeTo: Denomination;
  /** Entero, o vacío para cambiar todas las monedas. */
  exchangeAmount: string;
  description: string;
};

/** El pedido para el backend, o null si el formulario todavía no está completo o tiene errores. */
export function buildRequest(walletId: number, f: OperationForm): MovementRequest | null {
  const description = f.description.trim() || undefined;
  if (f.mode === "EXCHANGE") {
    const amount = f.exchangeAmount.trim();
    if (f.exchangeFrom === f.exchangeTo) return null;
    if (amount && (!/^\d{1,16}$/.test(amount) || !/[1-9]/.test(amount))) return null;
    return {
      type: "EXCHANGE",
      sourceWalletId: walletId,
      exchangeFrom: f.exchangeFrom,
      exchangeTo: f.exchangeTo,
      exchangeAmount: amount || undefined,
      description,
    };
  }
  if (!hasAmount(f.coins) || hasAmountErrors(f.coins)) return null;
  const coins = cleanInput(f.coins);
  switch (f.mode) {
    case "DEPOSIT":
      return { type: "DEPOSIT", targetWalletId: walletId, coins, description };
    case "WITHDRAWAL":
      return { type: "WITHDRAWAL", sourceWalletId: walletId, coins, description };
    case "ADJUST_ADD":
      return { type: "ADJUSTMENT", targetWalletId: walletId, coins, description };
    case "ADJUST_REMOVE":
      return { type: "ADJUSTMENT", sourceWalletId: walletId, coins, description };
    case "TRANSFER_OUT":
      return f.otherWalletId == null ? null : { type: "TRANSFER", sourceWalletId: walletId, targetWalletId: f.otherWalletId, coins, description };
    case "TRANSFER_IN":
      return f.otherWalletId == null ? null : { type: "TRANSFER", sourceWalletId: f.otherWalletId, targetWalletId: walletId, coins, description };
    case "THEFT":
      return null; // va por buildTheftRequest
  }
}
