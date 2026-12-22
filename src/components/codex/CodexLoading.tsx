import { LoadingState } from "@/components/ui";

/**
 * Límite de carga de cada tipo del Codex (`app/biblioteca/[edicion]/<tipo>/loading.tsx`), en el segmento
 * donde se separan la lista y la ficha.
 *
 * Hace falta para navegar (RF5-05). Sin él, el único límite es el de la raíz, y en el build de producción
 * el prefetch de la ficha llega sin su segmento: a veces, el clic de la lista a la ficha pedía la página
 * (RSC 200, completa) y la navegación nunca se confirmaba (la lista y su URL quedaban, sin errores).
 * Un límite en `[edicion]` no alcanza: tiene que estar en el tipo. Es el mismo caso que LG-03 en `/legal`.
 * Lo controla `codexLoading.test.ts`.
 */
export default function CodexLoading() {
  return <LoadingState />;
}
