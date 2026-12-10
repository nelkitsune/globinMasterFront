import { http } from "@/lib/http";
import type {
  EntityWalletRequest,
  Movement,
  MovementFilter,
  MovementPreview,
  MovementRequest,
  TreasurySummary,
  Wallet,
  WalletVisibility,
} from "@/types/treasury";

export const MOVEMENT_PAGE_SIZE = 20;

const base = (campaignId: number) => `/api/campaigns/${campaignId}/treasury`;

/**
 * Identificador de una operación. El backend no registra dos veces la misma clave del mismo
 * usuario: si un reintento llega con la misma clave y el mismo pedido, devuelve el original.
 * Se genera una por formulario abierto.
 */
export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Resumen de la tesorería. Al pedirlo, el backend crea los monederos de personaje que falten. */
export const getTreasury = async (campaignId: number): Promise<TreasurySummary> =>
  (await http.get<TreasurySummary>(base(campaignId))).data;

export const updateTreasurySettings = async (campaignId: number, playersCanTransfer: boolean) =>
  (await http.patch<{ playersCanTransfer: boolean }>(`${base(campaignId)}/settings`, { playersCanTransfer })).data;

export const getWallet = async (campaignId: number, walletId: number): Promise<Wallet> =>
  (await http.get<Wallet>(`${base(campaignId)}/wallets/${walletId}`)).data;

export const setWalletVisibility = async (campaignId: number, walletId: number, visibility: WalletVisibility): Promise<Wallet> =>
  (await http.patch<Wallet>(`${base(campaignId)}/wallets/${walletId}/visibility`, { visibility })).data;

export const createEntityWallet = async (campaignId: number, body: EntityWalletRequest): Promise<Wallet> =>
  (await http.post<Wallet>(`${base(campaignId)}/wallets`, body)).data;

export const updateEntityWallet = async (campaignId: number, walletId: number, body: EntityWalletRequest): Promise<Wallet> =>
  (await http.patch<Wallet>(`${base(campaignId)}/wallets/${walletId}`, body)).data;

export const setEntityWalletArchived = async (campaignId: number, walletId: number, archived: boolean): Promise<Wallet> =>
  (await http.post<Wallet>(`${base(campaignId)}/wallets/${walletId}/${archived ? "archive" : "restore"}`)).data;

/** Registra la operación. `replayed`: la clave ya existía y el backend devolvió el movimiento original. */
export async function executeMovement(campaignId: number, body: MovementRequest, idempotencyKey: string) {
  const res = await http.post<Movement>(`${base(campaignId)}/movements`, body, { headers: { "Idempotency-Key": idempotencyKey } });
  return { movement: res.data, replayed: res.status === 200 };
}

/** Mismo cálculo que la operación real, sin guardar nada. */
export const previewMovement = async (campaignId: number, body: MovementRequest): Promise<MovementPreview> =>
  (await http.post<MovementPreview>(`${base(campaignId)}/movements/preview`, body)).data;

/** Movimiento compensatorio (solo el director). */
export const correctMovement = async (campaignId: number, movementId: number, description: string, idempotencyKey: string) =>
  (
    await http.post<Movement>(`${base(campaignId)}/movements/${movementId}/correct`, { description: description || undefined }, {
      headers: { "Idempotency-Key": idempotencyKey },
    })
  ).data;

/** Revela a los jugadores un robo oculto y su corrección (solo el director). */
export const revealMovement = async (campaignId: number, movementId: number): Promise<Movement> =>
  (await http.post<Movement>(`${base(campaignId)}/movements/${movementId}/reveal`)).data;

/** Historial, del más nuevo al más viejo. El backend ya filtra lo que quien mira puede ver. */
export const listMovements = async (campaignId: number, filter: MovementFilter = {}): Promise<Movement[]> =>
  (
    await http.get<Movement[]>(`${base(campaignId)}/movements`, {
      params: { ...filter, limit: filter.limit ?? MOVEMENT_PAGE_SIZE, before: filter.before ?? undefined },
    })
  ).data;
