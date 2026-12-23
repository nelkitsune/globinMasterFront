"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { panelShift } from "@/lib/panelShift";
import { Icon } from "./Icon";

/**
 * Botón «ⓘ» que explica qué va en un campo. Es un *disclosure* (no un tooltip de hover, que no sirve en el
 * celular ni con teclado): se abre y se cierra con el mismo botón, con Escape o con un clic afuera. El panel se
 * corre lo justo para no salirse de la pantalla.
 */
export function InfoTip({ labelId, children, className }: {
  /**
   * Id de la etiqueta del campo: describe al botón («Más información, Tipo de objeto»). El nombre del botón no
   * repite la etiqueta para que buscar el campo por su etiqueta no encuentre también el botón.
   */
  labelId?: string;
  children: ReactNode;
  className?: string;
}) {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useLayoutEffect(() => {
    if (!open || !panelRef.current || !ref.current) return;
    setShift(panelShift(ref.current.getBoundingClientRect().left, panelRef.current.offsetWidth,
      document.documentElement.clientWidth));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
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

  return (
    <span ref={ref} className={cn("relative inline-flex", className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={t("moreInfo")}
        aria-describedby={labelId}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-faint transition-colors",
          "hover:bg-moss-50 hover:text-moss-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss-200",
          open && "bg-moss-50 text-moss-700"
        )}
      >
        <Icon name="info" size={16} aria-hidden="true" />
      </button>
      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        style={shift ? { transform: `translateX(${shift}px)` } : undefined}
        className="absolute left-0 top-full z-20 mt-1 w-72 max-w-[calc(100vw-1rem)] rounded-[var(--radius-control)] border border-line bg-paper p-3 text-sm font-normal text-ink shadow-lg"
      >
        {children}
      </div>
    </span>
  );
}
