"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem<T extends string> = { id: T; label: ReactNode; count?: number };

type TabsProps<T extends string> = {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  className?: string;
};

/** Qué bordes de una fila de pestañas tienen más pestañas fuera de la vista (medio píxel de redondeo no cuenta). */
export function tabFades(scrollLeft: number, scrollWidth: number, clientWidth: number): { start: boolean; end: boolean } {
  return { start: scrollLeft > 1, end: scrollLeft + clientWidth < scrollWidth - 1 };
}

/** Máscara que desvanece los bordes con más pestañas (sirve sobre cualquier fondo). */
function fadeMask({ start, end }: { start: boolean; end: boolean }): CSSProperties | undefined {
  if (!start && !end) return undefined;
  const mask = `linear-gradient(to right, ${start ? "transparent, #000 2rem" : "#000"}, ${end ? "#000 calc(100% - 2rem), transparent" : "#000"})`;
  return { maskImage: mask, WebkitMaskImage: mask };
}

/**
 * Pestañas accesibles (flechas izquierda/derecha para moverse). Si no entran, la fila se desplaza sin
 * barra (en Windows tapaba las pestañas con flechas): una máscara desvanece el borde que tiene más y la
 * elegida se desplaza a la vista.
 */
export function Tabs<T extends string>({ items, value, onChange, label, className }: TabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const [fades, setFades] = useState({ start: false, end: false });
  const firstRender = useRef(true);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () => setFades(tabFades(list.scrollLeft, list.scrollWidth, list.clientWidth));
    update();
    list.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [items.length]);

  // Al elegir otra pestaña, que se vea entera. En la primera carga no, para no mover la página.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    refs.current[items.findIndex((i) => i.id === value)]?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [value, items]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
    refs.current[next]?.focus();
    onChange(items[next].id);
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      data-tab-fades={[fades.start && "start", fades.end && "end"].filter(Boolean).join(" ") || undefined}
      style={fadeMask(fades)}
      className={cn(
        "flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-line)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {items.map((item, i) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`tab-${item.id}`}
            aria-selected={active}
            aria-controls={`panel-${item.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[0.95rem] font-semibold transition-colors",
              active ? "border-moss-600 text-ink" : "border-transparent text-ink-faint hover:text-ink"
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className={cn("tabular rounded-full px-1.5 text-xs", active ? "bg-moss-100 text-moss-800" : "bg-parchment text-ink-faint")}>
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, active, children }: { id: string; active: boolean; children: ReactNode }) {
  if (!active) return null;
  return (
    <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} className="pt-6">
      {children}
    </div>
  );
}
