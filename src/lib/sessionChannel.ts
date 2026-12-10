/**
 * Aviso de inicio y cierre de sesión, y de cambio de idioma, entre las ventanas y pestañas de la
 * app (BroadcastChannel, mismo origen). No lleva datos: cada ventana vuelve a preguntarle al
 * backend, o relee la cookie del idioma.
 */
export type SessionMessage = { type: "login" | "logout" | "locale" };

export const SESSION_CHANNEL = "gm:sesion";

let channel: BroadcastChannel | null | undefined;

const getChannel = (): BroadcastChannel | null => {
  if (channel !== undefined) return channel;
  channel = typeof window !== "undefined" && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(SESSION_CHANNEL) : null;
  return channel;
};

export const announceSession = (type: SessionMessage["type"]) => getChannel()?.postMessage({ type } satisfies SessionMessage);

export const onSessionMessage = (listener: (msg: SessionMessage) => void) => {
  const ch = getChannel();
  if (!ch) return () => undefined;
  const handler = (e: MessageEvent<SessionMessage>) => {
    if (e.data?.type === "login" || e.data?.type === "logout" || e.data?.type === "locale") listener(e.data);
  };
  ch.addEventListener("message", handler);
  return () => ch.removeEventListener("message", handler);
};
