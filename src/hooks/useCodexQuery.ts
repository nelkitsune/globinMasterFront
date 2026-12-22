"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { parseState, serializeState, withValues, type CodexState } from "@/lib/codex/filters";

/**
 * Estado de búsqueda del Codex guardado en la URL (no en Zustand): se puede compartir, sobrevive a
 * recargar y a "atrás", y al volver de una ficha la lista sigue igual. Cada cambio reemplaza la URL
 * sin mover el scroll; la query queda en forma canónica (claves y valores ordenados).
 *
 * Se usa `history.replaceState` y no `router.replace`: Next lo sincroniza con `useSearchParams` sin
 * volver a pedir la página al servidor, así una casilla o un chip cambian al instante (con el router,
 * el control quedaba con el valor viejo hasta que llegaba la respuesta).
 */
export function useCodexQuery() {
  const pathname = usePathname();
  const search = useSearchParams();
  const state = useMemo(() => parseState(new URLSearchParams(search.toString())), [search]);

  const replace = useCallback(
    (next: CodexState) => {
      const qs = serializeState(next);
      window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname]
  );

  const set = useCallback((key: string, values: string[]) => replace(withValues(state, key, values)), [replace, state]);

  /** Varias claves a la vez (por ejemplo, limpiar un filtro con su modo). */
  const setMany = useCallback(
    (changes: Record<string, string[]>) => {
      let next = state;
      for (const [key, values] of Object.entries(changes)) next = withValues(next, key, values);
      replace(next);
    },
    [replace, state]
  );

  return { state, set, setMany, replace };
}
