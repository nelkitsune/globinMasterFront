"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceLayer } from "@/components/workspace/WorkspaceLayer";

/** Prefijo de las ventanas independientes: muestran solo la herramienta. */
export const WINDOW_PREFIX = "/ventana";

/**
 * Marco de cada página. En las ventanas independientes (/ventana/...) va solo el contenido, sin
 * barra, pie ni ventanas flotantes. En el resto, la app completa.
 */
export function AppShell({ nav, footer, children }: { nav: ReactNode; footer: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === WINDOW_PREFIX || pathname.startsWith(`${WINDOW_PREFIX}/`)) {
    return (
      <main id="contenido" className="w-full flex-1 px-4 py-4">
        {children}
      </main>
    );
  }
  return (
    <>
      {nav}
      {/* Alto mínimo de la ventana menos el header (h-16 + borde): el footer arranca fuera de la
          vista y no salta cuando llega el contenido que se carga en el navegador (CLS). */}
      <main id="contenido" className="mx-auto min-h-[calc(100dvh-4.0625rem)] w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
      {footer}
      <WorkspaceLayer />
    </>
  );
}
