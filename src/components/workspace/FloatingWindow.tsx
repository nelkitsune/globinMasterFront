"use client";

import { useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { useWorkspaceStore, type FloatingWindowState, type Rect } from "@/store/useWorkspaceStore";
import { Icon, IconButton, type IconName } from "@/components/ui";

const KEY_STEP = 24;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

type Props = {
  win: FloatingWindowState;
  title: string;
  icon: IconName;
  /** Pasa la herramienta a una ventana independiente del navegador. */
  onPopOut: () => void;
  children: ReactNode;
};

/**
 * Ventana flotante no modal: se arrastra por la barra de título, se redimensiona desde la esquina
 * y se mueve también con el teclado (el botón de mover acepta flechas, y Mayús + flechas cambia el
 * tamaño). Al tocarla pasa adelante. Minimizada sigue montada (no pierde su estado) pero oculta.
 * En pantallas chicas ocupa todo el ancho debajo de la barra de navegación.
 */
export function FloatingWindow({ win, title, icon, onPopOut, children }: Props) {
  const t = useTranslations("windows");
  const titleId = useId();
  const focus = useWorkspaceStore((s) => s.focus);
  const setRect = useWorkspaceStore((s) => s.setRect);
  const minimize = useWorkspaceStore((s) => s.minimize);
  const close = useWorkspaceStore((s) => s.close);
  const drag = useRef<{ mode: "move" | "resize"; startX: number; startY: number; rect: Rect } | null>(null);

  const rect: Rect = { x: win.x, y: win.y, w: win.w, h: win.h };

  const startDrag = (mode: "move" | "resize") => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    // Los botones de la barra de título no arrastran.
    if (mode === "move" && (e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, startX: e.clientX, startY: e.clientY, rect };
    focus(win.id);
  };

  const onDrag = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    setRect(win.id, d.mode === "move" ? { ...d.rect, x: d.rect.x + dx, y: d.rect.y + dy } : { ...d.rect, w: d.rect.w + dx, h: d.rect.h + dy });
  };

  const endDrag = (e: PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const onMoveKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const dir = ARROWS[e.key];
    if (!dir) return;
    e.preventDefault();
    const [dx, dy] = dir.map((v) => v * KEY_STEP);
    setRect(win.id, e.shiftKey ? { ...rect, w: rect.w + dx, h: rect.h + dy } : { ...rect, x: rect.x + dx, y: rect.y + dy });
  };

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-window={win.id}
      hidden={win.minimized}
      onPointerDownCapture={() => focus(win.id)}
      onFocusCapture={() => focus(win.id)}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex: win.z }}
      className={cn(
        "pointer-events-auto fixed flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line-strong bg-paper shadow-[var(--shadow-float)]",
        // Celular: a pantalla completa debajo del header (pisa la posición guardada).
        "max-sm:!left-0 max-sm:!top-16 max-sm:!h-[calc(100dvh-4rem)] max-sm:!w-full max-sm:rounded-none"
      )}
    >
      <header
        onPointerDown={startDrag("move")}
        onPointerMove={onDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="flex shrink-0 cursor-grab touch-none select-none items-center gap-2 border-b border-line bg-vellum py-1.5 pl-2 pr-1.5 active:cursor-grabbing"
      >
        <button
          type="button"
          onKeyDown={onMoveKey}
          aria-label={t("move", { title })}
          title={t("move", { title })}
          className="flex h-8 w-8 shrink-0 cursor-move items-center justify-center rounded-[var(--radius-control)] text-moss-700 hover:bg-moss-50"
        >
          <Icon name={icon} size={18} />
        </button>
        <h2 id={titleId} className="min-w-0 flex-1 truncate font-display text-base font-bold">{title}</h2>
        <IconButton icon="external" size="sm" label={t("popOut", { title })} onClick={onPopOut} />
        <IconButton icon="minimize" size="sm" label={t("minimize", { title })} onClick={() => minimize(win.id)} />
        <IconButton icon="x" size="sm" label={t("close", { title })} onClick={() => close(win.id)} />
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-4">{children}</div>
      <span
        role="presentation"
        title={t("resize", { title })}
        onPointerDown={startDrag("resize")}
        onPointerMove={onDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="absolute bottom-0 right-0 hidden h-4 w-4 cursor-nwse-resize touch-none sm:block"
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4 text-ink-faint" aria-hidden="true">
          <path d="M14 6 6 14M14 10l-4 4" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      </span>
    </section>
  );
}
