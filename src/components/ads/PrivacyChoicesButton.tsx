"use client";

import { adsEnabled } from "@/lib/ads/config";

type GoogleFc = { callbackQueue?: Array<() => void>; showRevocationMessage?: () => void };

/**
 * "Preferencias de privacidad": vuelve a abrir el mensaje de consentimiento de Google (Privacidad y
 * mensajes de AdSense), para que quien ya eligió pueda cambiar o retirar su consentimiento, como
 * exige Google en el EEE, Reino Unido y Suiza. Solo aparece con los anuncios activos.
 */
export function PrivacyChoicesButton({ label, className }: { label: string; className?: string }) {
  if (!adsEnabled()) return null;
  const open = () => {
    const w = window as unknown as { googlefc?: GoogleFc };
    w.googlefc = w.googlefc || {};
    w.googlefc.callbackQueue = w.googlefc.callbackQueue || [];
    w.googlefc.callbackQueue.push(() => w.googlefc?.showRevocationMessage?.());
  };
  return (
    <button type="button" onClick={open} className={className}>
      {label}
    </button>
  );
}
