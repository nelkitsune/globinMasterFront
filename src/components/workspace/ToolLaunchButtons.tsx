"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ROUTES, type ToolId } from "@/lib/routes";
import { cn } from "@/lib/cn";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { Alert, Button, ButtonLink, Icon, buttonClasses, type IconName } from "@/components/ui";
import { openToolWindow } from "./openToolWindow";
import { useToolTitle } from "./tools";

type Props = {
  tool: ToolId;
  campaignId?: number | null;
  campaignName?: string;
  /** Sin el botón "Abrir" (por ejemplo, si ya se está en esa página). */
  hidePageLink?: boolean;
  size?: "sm" | "md";
  /** Variante del botón "Abrir": primaria en las tarjetas, secundaria donde compite con otra acción. */
  openVariant?: "primary" | "secondary";
};

/**
 * Abrir una herramienta: "Abrir" la muestra en la página, y el desplegable "Abrir en…" ofrece la
 * ventana flotante (dentro de la app) y la ventana independiente del navegador. Es un "disclosure"
 * como el de la barra (no un role="menu"): se cierra con Escape, con un clic afuera, al sacar el
 * foco y al elegir. La ventana nueva se abre en el mismo clic (si no, el navegador la bloquea); si
 * igual la bloquea, se ofrece un link.
 */
export function ToolLaunchButtons({ tool, campaignId = null, campaignName, hidePageLink = false, size = "md", openVariant = "primary" }: Props) {
  const tw = useTranslations("windows");
  const title = useToolTitle(tool, campaignName);
  const openFloating = useWorkspaceStore((s) => s.open);
  const [blocked, setBlocked] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const [shift, setShift] = useState(0);
  const panelId = useId();

  // El panel se abre alineado con el botón y se corre lo justo para no salirse de la pantalla.
  useLayoutEffect(() => {
    if (!open || !panelRef.current || !ref.current) return;
    setShift(panelShift(ref.current.getBoundingClientRect().left, panelRef.current.offsetWidth, document.documentElement.clientWidth));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const option = (icon: IconName, label: string, hint: string, onClick: () => void) => (
    <li>
      <button
        type="button"
        onClick={() => { setOpen(false); onClick(); }}
        className="flex w-full items-start gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left hover:bg-moss-50 focus-visible:bg-moss-50"
      >
        <Icon name={icon} size={18} className="mt-0.5 shrink-0 text-moss-700" />
        <span>
          <span className="block text-sm font-semibold text-ink">{label}</span>
          <span className="block text-sm text-ink-soft">{hint}</span>
        </span>
      </button>
    </li>
  );

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={tw("launchLabel", { title })} className="flex flex-wrap gap-2">
        {hidePageLink ? null : (
          <ButtonLink href={ROUTES.tools.page(tool, campaignId)} variant={openVariant} size={size} icon="play" aria-label={tw("launchLabel", { title })}>
            {tw("open")}
          </ButtonLink>
        )}
        <div
          ref={ref}
          className="relative"
          onBlur={(e) => {
            if (open && !ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
          }}
        >
          <button
            ref={buttonRef}
            type="button"
            className={buttonClasses("secondary", size)}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
          >
            {tw("openIn")}
            <Icon name="chevronDown" size={size === "sm" ? 16 : 18} className={cn("transition-transform", open && "rotate-180")} />
          </button>
          <ul
            ref={panelRef}
            id={panelId}
            hidden={!open}
            style={{ left: shift }}
            className="absolute top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-[var(--radius-card)] border border-line bg-paper p-1.5 shadow-[var(--shadow-float)]"
          >
            {open ? (
              <>
                {option("window", tw("openFloating"), tw("openFloatingHint"), () => openFloating(tool, campaignId, campaignName))}
                {option("external", tw("openWindow"), tw("openWindowHint"), () => setBlocked(!openToolWindow(tool, campaignId)))}
              </>
            ) : null}
          </ul>
        </div>
      </div>
      {blocked ? (
        <Alert
          tone="warning"
          action={
            <Button size="sm" variant="ghost" onClick={() => setBlocked(false)}>{tw("dismiss")}</Button>
          }
        >
          <p>{tw("popupBlocked")}</p>
          <a href={ROUTES.window(tool, campaignId)} target="_blank" className="mt-1 inline-block font-semibold text-moss-700 underline">
            {tw("popupLink", { title })}
          </a>
        </Alert>
      ) : null}
    </div>
  );
}

const MARGIN = 8;

/** Cuánto correr el panel (en px, relativo al botón) para que quede dentro del ancho visible. */
export function panelShift(anchorLeft: number, panelWidth: number, viewportWidth: number): number {
  const overflow = anchorLeft + panelWidth - (viewportWidth - MARGIN);
  if (overflow <= 0) return 0;
  return -Math.min(overflow, Math.max(0, anchorLeft - MARGIN));
}
