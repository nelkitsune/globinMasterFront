import type { DiceRoll } from "@/types/dice";

/**
 * Aviso entre las ventanas propias (misma sesión del navegador) de que hay una tirada nueva, para
 * que la ventana flotante y la independiente muestren lo mismo al instante. Los demás jugadores
 * la ven en el próximo refresco del historial.
 */
export const DICE_CHANNEL = "gm:tiradas";

/** "local": sin sesión; "personal": historial general de la cuenta; un número: esa campaña. */
export type RollScope = "local" | "personal" | number;
export type RollMessage = { type: "rolled"; scope: RollScope; roll: DiceRoll } | { type: "cleared"; scope: RollScope };

let channel: BroadcastChannel | null | undefined;

const getChannel = (): BroadcastChannel | null => {
  if (channel !== undefined) return channel;
  channel = typeof window !== "undefined" && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(DICE_CHANNEL) : null;
  return channel;
};

/** Oyentes de esta misma pestaña: BroadcastChannel no le entrega el mensaje a quien lo manda. */
const localListeners = new Set<(msg: RollMessage) => void>();

/** Avisa a las otras ventanas y a los otros gestores abiertos en esta (página + ventana flotante). */
export const announceRoll = (msg: RollMessage) => {
  getChannel()?.postMessage(msg);
  localListeners.forEach((l) => l(msg));
};

export const onRollMessage = (listener: (msg: RollMessage) => void) => {
  localListeners.add(listener);
  const ch = getChannel();
  const handler = (e: MessageEvent<RollMessage>) => {
    if (e.data?.type === "rolled" || e.data?.type === "cleared") listener(e.data);
  };
  ch?.addEventListener("message", handler);
  return () => {
    localListeners.delete(listener);
    ch?.removeEventListener("message", handler);
  };
};
