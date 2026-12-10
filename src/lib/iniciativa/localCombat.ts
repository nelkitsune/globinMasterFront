import { useIniciativaStore } from "@/store/useIniciativaStore";
import { bindCombatChannel } from "./channel";

export const LOCAL_COMBAT_KEY = "local";

let connected = false;

/**
 * Restaura el combate sin campaña de sessionStorage y lo conecta con las otras ventanas.
 * Se llama al montar el gestor; las siguientes llamadas no hacen nada.
 */
export async function connectLocalCombat() {
  if (connected || typeof window === "undefined") return;
  connected = true;
  await useIniciativaStore.persist.rehydrate();
  const link = bindCombatChannel(LOCAL_COMBAT_KEY, useIniciativaStore, { answerHello: true });
  // Si otra ventana ya tiene el combate abierto, manda el suyo y esta lo adopta.
  link.hello();
}

/** Borra el combate sin campaña de esta ventana y de sessionStorage (al cerrar sesión). */
export function clearLocalCombat() {
  useIniciativaStore.getState().resetStore();
  if (typeof window !== "undefined") useIniciativaStore.persist.clearStorage();
}
