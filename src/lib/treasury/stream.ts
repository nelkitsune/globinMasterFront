/** Eventos del stream de la tesorería (`GET /api/campaigns/{id}/treasury/stream`). */
export const STREAM_EVENT_TYPES = ["movement", "reveal", "wallet", "settings"] as const;

export type TreasuryStreamEvent = {
  /** `resync`: no viene del servidor; se generó al reconectar o al consultar sin conexión en vivo. */
  type: (typeof STREAM_EVENT_TYPES)[number] | "resync";
  /** Monederos que cambiaron, solo los que quien mira puede ver. */
  walletIds: number[];
  /** El movimiento nuevo o revelado; null si quien mira no puede verlo (un robo oculto). */
  movementId: number | null;
};

export const RESYNC: TreasuryStreamEvent = { type: "resync", walletIds: [], movementId: null };

export const treasuryStreamUrl = (campaignId: number) => `/api/campaigns/${campaignId}/treasury/stream`;

/** Lee los datos de un evento. Si no se entienden, se pide todo de nuevo. */
export function parseStreamEvent(type: TreasuryStreamEvent["type"], data: string): TreasuryStreamEvent {
  try {
    const raw = JSON.parse(data) as { walletIds?: unknown; movementId?: unknown };
    const walletIds = Array.isArray(raw.walletIds) ? raw.walletIds.filter((x): x is number => typeof x === "number") : [];
    const movementId = typeof raw.movementId === "number" ? raw.movementId : null;
    return { type, walletIds, movementId };
  } catch {
    return RESYNC;
  }
}

/** Si un monedero tiene que recargarse por estos eventos. */
export const affectsWallet = (events: TreasuryStreamEvent[], walletId: number) =>
  events.some((e) => e.type === "settings" || e.type === "wallet" || e.type === "resync" || e.walletIds.includes(walletId));
