"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { adPlacementFor, adsClient, adSlot, type AdPlacement } from "@/lib/ads/config";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Un bloque de anuncios de Google AdSense.
 *
 * Solo se muestra si los anuncios están activos, la ubicación tiene su ID de bloque y la ruta
 * actual lleva esa ubicación (`adPlacementFor`). Va siempre fuera de formularios y botones.
 * Reserva el alto antes de que llegue el anuncio, para que la página no salte (CLS); si Google no
 * tiene un anuncio para mostrar, el bloque se oculta entero (ver `.ad-slot` en globals.css).
 */
export function AdSlot({ placement, className = "" }: { placement: AdPlacement; className?: string }) {
  if (!adsClient() || !adSlot(placement)) return null;
  return (
    <Suspense fallback={null}>
      <AdSlotInner placement={placement} className={className} />
    </Suspense>
  );
}

function AdSlotInner({ placement, className }: { placement: AdPlacement; className: string }) {
  const t = useTranslations("ads");
  const pathname = usePathname();
  const search = useSearchParams();
  if (adPlacementFor(pathname, search) !== placement) return null;
  const query = search.toString();
  return (
    <aside aria-label={t("label")} className={`ad-slot mx-auto my-8 w-full max-w-3xl ${className}`}>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">{t("label")}</p>
      {/* Un bloque nuevo por ruta: AdSense no vuelve a llenar un <ins> que ya llenó. */}
      <AdUnit key={`${pathname}?${query}`} client={adsClient()} slot={adSlot(placement)} />
    </aside>
  );
}

function AdUnit({ client, slot }: { client: string; slot: string }) {
  const pushed = useRef(false);
  useEffect(() => {
    // En desarrollo React monta dos veces: AdSense falla si se pide dos veces el mismo bloque.
    if (pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Un bloqueador de anuncios o un error de Google no tiene que romper la página.
    }
  }, []);
  return (
    <ins
      className="adsbygoogle block min-h-[280px] w-full"
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}
