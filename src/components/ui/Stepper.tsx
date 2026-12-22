"use client";

import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

export type StepItem = { key: string; label: string };

type StepperProps = {
  steps: StepItem[];
  /** Índice del paso actual. */
  current: number;
  /** Último paso al que se llegó: hasta ahí se puede volver con un clic. */
  reached: number;
  onSelect: (index: number) => void;
  /** Nombre del conjunto de pasos, para lectores de pantalla. */
  label: string;
  className?: string;
};

/**
 * Pasos de un asistente. Cada paso ya visitado es un botón; el actual lleva aria-current="step".
 * En pantallas angostas se ven solo los números y el nombre del paso actual.
 */
export function Stepper({ steps, current, reached, onSelect, label, className }: StepperProps) {
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {steps.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const enabled = i <= reached && !active;
          return (
            <li key={step.key} className="flex items-center gap-1">
              {i > 0 ? <span aria-hidden="true" className="h-px w-3 bg-line-strong sm:w-5" /> : null}
              <button
                type="button"
                onClick={() => onSelect(i)}
                disabled={!enabled}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full px-2 py-1 text-sm transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss-200",
                  active && "bg-moss-50 font-semibold text-moss-800",
                  enabled && "text-ink-soft hover:bg-parchment hover:text-ink",
                  !enabled && !active && "cursor-default text-ink-faint"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                    active && "border-moss-700 bg-moss-700 text-vellum",
                    done && "border-moss-700 text-moss-700",
                    !active && !done && "border-line-strong"
                  )}
                >
                  {done ? <Icon name="check" size={14} /> : i + 1}
                </span>
                <span className={cn(!active && "sr-only sm:not-sr-only")}>{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
