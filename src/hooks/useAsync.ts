"use client";

import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";
import { useLocale } from "next-intl";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";

export type UseAsyncResult<T> = {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  /** Código HTTP del error, si lo hubo (útil para distinguir 404). */
  status: number | undefined;
  reload: () => void;
  setData: (updater: T | ((prev: T | undefined) => T)) => void;
};

/**
 * Ejecuta una carga asíncrona y expone data/loading/error.
 * Ignora respuestas de cargas anteriores si las dependencias cambian a mitad de camino.
 * Vuelve a cargar cuando cambia el idioma de la interfaz, porque la API responde en ese idioma.
 *
 * Con `initialData` (por ejemplo, el dato que ya trajo el servidor) arranca con ese valor y se
 * saltea la primera carga. Las siguientes (cambio de dependencias, idioma o reload) son normales.
 */
export function useAsync<T>(
  fn: () => Promise<T>,
  deps: DependencyList,
  options: { enabled?: boolean; initialData?: T } = {}
): UseAsyncResult<T> {
  const enabled = options.enabled ?? true;
  const [data, setDataState] = useState<T | undefined>(options.initialData);
  const [loading, setLoading] = useState(enabled && options.initialData === undefined);
  const skipFirstLoad = useRef(options.initialData !== undefined);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | undefined>(undefined);
  const [tick, setTick] = useState(0);
  const locale = useLocale();
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    if (skipFirstLoad.current) {
      skipFirstLoad.current = false;
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setStatus(undefined);
    fnRef
      .current()
      .then((result) => {
        if (!cancelled) setDataState(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err));
        setStatus(getErrorStatus(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled, locale]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((updater: T | ((prev: T | undefined) => T)) => {
    setDataState((prev) => (typeof updater === "function" ? (updater as (p: T | undefined) => T)(prev) : updater));
  }, []);

  return { data, loading, error, status, reload, setData };
}

/** Devuelve el valor después de que deja de cambiar durante `delay` ms. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
