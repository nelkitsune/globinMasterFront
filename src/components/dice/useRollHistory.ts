"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { ROLL_PAGE_SIZE } from "@/api/diceApi";
import { getErrorMessage } from "@/lib/errors";
import { onRollMessage, type RollScope } from "@/lib/dice/channel";
import { readLocalRolls, rollKey } from "@/lib/dice/localHistory";
import type { DiceRoll } from "@/types/dice";

type Options = {
  scope: RollScope;
  /** Página del backend (antes de `before`). null: historial local de la pestaña. */
  loader: ((before: number | null) => Promise<DiceRoll[]>) | null;
  /** Qué tiradas avisadas por otras ventanas entran en esta lista (por ejemplo, según el filtro). */
  accept?: (roll: DiceRoll) => boolean;
  /** Refresco periódico (ms) mientras la pestaña está visible. */
  pollMs?: number;
  enabled?: boolean;
  /** Cambia la lista que se pide (filtro, campaña). */
  deps: unknown[];
};

/**
 * Historial de tiradas: primera página, "cargar más", refresco periódico y las tiradas nuevas
 * que avisan las otras ventanas del usuario. No repite tiradas (las compara por id).
 */
export function useRollHistory({ scope, loader, accept, pollMs, enabled = true, deps }: Options) {
  const locale = useLocale();
  const [items, setItems] = useState<DiceRoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const acceptRef = useRef(accept);
  acceptRef.current = accept;
  const generation = useRef(0);

  const add = useCallback((roll: DiceRoll) => {
    setItems((list) => (list.some((r) => rollKey(r) === rollKey(roll)) ? list : [roll, ...list]));
  }, []);

  const load = useCallback(async () => {
    const gen = ++generation.current;
    const fn = loaderRef.current;
    if (!fn) {
      setItems(readLocalRolls());
      setHasMore(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const page = await fn(null);
      if (gen !== generation.current) return;
      setItems(page);
      setHasMore(page.length === ROLL_PAGE_SIZE);
    } catch (err) {
      if (gen === generation.current) setError(getErrorMessage(err));
    } finally {
      if (gen === generation.current) setLoading(false);
    }
  }, []);

  /** Trae la primera página y la combina con lo que ya estaba cargado, sin perder "cargar más". */
  const refresh = useCallback(async () => {
    const fn = loaderRef.current;
    if (!fn) return;
    const gen = generation.current;
    try {
      const fresh = await fn(null);
      if (gen !== generation.current || fresh.length === 0) return;
      const oldest = Math.min(...fresh.map((r) => r.id ?? Number.MAX_SAFE_INTEGER));
      setItems((list) => [...fresh, ...list.filter((r) => r.id != null && r.id < oldest)]);
    } catch {
      // Un refresco fallido no tapa el historial: se reintenta en el próximo ciclo.
    }
  }, []);

  const loadMore = useCallback(async () => {
    const fn = loaderRef.current;
    const last = items[items.length - 1]?.id;
    if (!fn || last == null) return;
    const gen = generation.current;
    setLoadingMore(true);
    try {
      const page = await fn(last);
      if (gen !== generation.current) return;
      setItems((list) => [...list, ...page.filter((r) => !list.some((x) => x.id === r.id))]);
      setHasMore(page.length === ROLL_PAGE_SIZE);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }, [items]);

  useEffect(() => {
    if (!enabled) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, locale, load, ...deps]);

  // Tiradas de las otras ventanas del usuario (o de otro gestor abierto en esta).
  useEffect(() => {
    if (!enabled) return;
    return onRollMessage((msg) => {
      if (msg.scope !== scope) return;
      if (msg.type === "cleared") {
        setItems([]);
        setHasMore(false);
        return;
      }
      if (!acceptRef.current || acceptRef.current(msg.roll)) add(msg.roll);
    });
  }, [enabled, scope, add]);

  useEffect(() => {
    if (!enabled || !pollMs || !loader) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, pollMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, pollMs, loader, refresh]);

  return { items, loading, loadingMore, error, hasMore, add, loadMore, reload: load, clear: () => setItems([]) };
}
