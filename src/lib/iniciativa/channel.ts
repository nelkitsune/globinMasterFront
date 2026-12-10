import type { IniciativaData, IniciativaStore } from "@/store/useIniciativaStore";

/**
 * Sincronización de un combate entre ventanas y pestañas del mismo navegador con BroadcastChannel
 * (mismo origen, no pasa por la red ni por el backend).
 *
 * - "state": una ventana cambió el combate; las demás lo copian.
 * - "hello": una ventana nueva pide el estado actual; las que tienen ese combate responden.
 * - "version": el combate de campaña se guardó en el backend con esta versión.
 * - "reset": el combate de campaña se borró ("empezar de cero").
 */
export type CombatMessage =
  | { type: "state"; key: string; from: string; data: IniciativaData }
  | { type: "hello"; key: string; from: string }
  | { type: "version"; key: string; from: string; version: number | null }
  | { type: "reset"; key: string; from: string };

/** Omit que se aplica a cada variante de la unión. */
type Outgoing = CombatMessage extends infer M ? (M extends CombatMessage ? Omit<M, "from"> : never) : never;

export const COMBAT_CHANNEL = "gm:iniciativa";

/** Identifica a esta ventana para ignorar sus propios mensajes. */
export const WINDOW_ID = Math.random().toString(36).slice(2);

let channel: BroadcastChannel | null | undefined;
const listeners = new Set<(msg: CombatMessage) => void>();

const getChannel = (): BroadcastChannel | null => {
  if (channel !== undefined) return channel;
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return (channel = null);
  channel = new BroadcastChannel(COMBAT_CHANNEL);
  channel.onmessage = (e: MessageEvent<CombatMessage>) => {
    if (!e.data || e.data.from === WINDOW_ID) return;
    listeners.forEach((l) => l(e.data));
  };
  return channel;
};

export const postCombat = (msg: Outgoing) =>
  getChannel()?.postMessage({ ...msg, from: WINDOW_ID } as CombatMessage);

export const onCombatMessage = (listener: (msg: CombatMessage) => void) => {
  getChannel();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const dataOf = (s: IniciativaData): IniciativaData => ({ lista: s.lista, asalto: s.asalto });

/**
 * Conecta un store al canal: publica cada cambio propio y aplica los ajenos sin volver a
 * publicarlos. `onLocalChange` se llama solo con los cambios hechos en esta ventana.
 * Devuelve `applyRemote` (para cargar datos sin publicarlos) y la función para desconectar.
 */
export function bindCombatChannel(
  key: string,
  store: IniciativaStore,
  opts: { answerHello?: boolean; onLocalChange?: (data: IniciativaData) => void; onMessage?: (msg: CombatMessage) => void } = {}
) {
  let applying = false;
  const applyRemote = (data: IniciativaData) => {
    applying = true;
    try {
      store.setState(dataOf(data));
    } finally {
      applying = false;
    }
  };

  const unsubscribe = store.subscribe((s, prev) => {
    if (applying || (s.lista === prev.lista && s.asalto === prev.asalto)) return;
    const data = dataOf(s);
    postCombat({ type: "state", key, data });
    opts.onLocalChange?.(data);
  });

  const unlisten = onCombatMessage((msg) => {
    if (msg.key !== key) return;
    if (msg.type === "state") applyRemote(msg.data);
    else if (msg.type === "hello" && opts.answerHello) postCombat({ type: "state", key, data: dataOf(store.getState()) });
    opts.onMessage?.(msg);
  });

  return {
    applyRemote,
    hello: () => postCombat({ type: "hello", key }),
    dispose: () => {
      unsubscribe();
      unlisten();
    },
  };
}
