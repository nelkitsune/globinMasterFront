"use client";

import { useEffect, useRef, useState } from "react";
import { parseStreamEvent, RESYNC, STREAM_EVENT_TYPES, treasuryStreamUrl, type TreasuryStreamEvent } from "@/lib/treasury/stream";

/** `live`: conectado. `connecting`: conectando o reconectando. `polling`: sin conexión en vivo; se consulta cada 30 s. */
export type TreasuryStreamStatus = "connecting" | "live" | "polling";

/** Junta los eventos que llegan casi a la vez (una transferencia, una corrección) en una sola recarga. */
export const COALESCE_MS = 250;
/** Cada cuánto se consulta sin conexión en vivo, y cada cuánto se reintenta conectar si el servidor la rechazó. */
export const POLL_MS = 30_000;

/**
 * Tiempo real de la tesorería. Llama a `onChange` con los eventos de cada tanda; los eventos traen
 * solo ids, así que quien escucha vuelve a pedir los datos (con todos los permisos del backend).
 *
 * - Al reconectar avisa un `resync`, por si se perdió algo mientras tanto.
 * - Si la conexión se cae, consulta cada 30 s hasta que vuelva (el navegador reconecta solo; si el
 *   servidor la rechazó, se reintenta cada 30 s).
 */
export function useTreasuryStream(
  campaignId: number,
  onChange: (events: TreasuryStreamEvent[]) => void,
  enabled = true
): TreasuryStreamStatus {
  const [status, setStatus] = useState<TreasuryStreamStatus>("connecting");
  const callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  });

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let source: EventSource | null = null;
    let everReady = false;
    let pending: TreasuryStreamEvent[] = [];
    let flushTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let pollTimer: ReturnType<typeof setInterval> | undefined;

    const push = (event: TreasuryStreamEvent) => {
      pending.push(event);
      clearTimeout(flushTimer);
      flushTimer = setTimeout(() => {
        const batch = pending;
        pending = [];
        if (!disposed) callback.current(batch);
      }, COALESCE_MS);
    };
    const startPolling = () => {
      pollTimer ??= setInterval(() => push(RESYNC), POLL_MS);
    };
    const stopPolling = () => {
      clearInterval(pollTimer);
      pollTimer = undefined;
    };

    const connect = () => {
      if (disposed) return;
      if (typeof EventSource === "undefined") {
        setStatus("polling");
        startPolling();
        return;
      }
      const es = new EventSource(treasuryStreamUrl(campaignId), { withCredentials: true });
      source = es;
      es.addEventListener("ready", () => {
        setStatus("live");
        stopPolling();
        if (everReady) push(RESYNC); // reconectó: lo que pasó en el medio no llegó
        everReady = true;
      });
      for (const type of STREAM_EVENT_TYPES) {
        es.addEventListener(type, (e) => push(parseStreamEvent(type, (e as MessageEvent<string>).data)));
      }
      es.onerror = () => {
        if (disposed) return;
        startPolling();
        if (es.readyState === EventSource.CLOSED) {
          // El servidor la rechazó (sesión vencida, ya no es miembro, backend caído): se reintenta más tarde.
          setStatus("polling");
          es.close();
          retryTimer = setTimeout(connect, POLL_MS);
        } else {
          setStatus("connecting"); // el navegador reconecta solo
        }
      };
    };

    setStatus("connecting");
    connect();
    return () => {
      disposed = true;
      source?.close();
      clearTimeout(flushTimer);
      clearTimeout(retryTimer);
      stopPolling();
    };
  }, [campaignId, enabled]);

  return status;
}
