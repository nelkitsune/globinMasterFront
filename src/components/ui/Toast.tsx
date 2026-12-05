"use client";

import { create } from "zustand";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";
import { useTranslations } from "next-intl";

type ToastTone = "success" | "error" | "info";
type ToastItem = { id: number; tone: ToastTone; message: string };

type ToastStore = {
  items: ToastItem[];
  push: (tone: ToastTone, message: string) => void;
  dismiss: (id: number) => void;
};

let nextId = 1;

const useToastStore = create<ToastStore>((set, get) => ({
  items: [],
  push: (tone, message) => {
    const id = nextId++;
    set({ items: [...get().items.slice(-3), { id, tone, message }] });
    window.setTimeout(() => get().dismiss(id), tone === "error" ? 7000 : 4000);
  },
  dismiss: (id) => set({ items: get().items.filter((t) => t.id !== id) }),
}));

/** Avisos breves que confirman una acción (reemplaza window.alert). */
export const toast = {
  success: (message: string) => useToastStore.getState().push("success", message),
  error: (message: string) => useToastStore.getState().push("error", message),
  info: (message: string) => useToastStore.getState().push("info", message),
};

const toneStyles: Record<ToastTone, string> = {
  success: "border-moss-300 text-moss-800",
  error: "border-blood/40 text-blood-deep",
  info: "border-line-strong text-ink",
};

export function Toaster() {
  const items = useToastStore((s) => s.items);
  const dismiss = useToastStore((s) => s.dismiss);
  const tc = useTranslations("common");
  return (
    <div
      aria-live="polite"
      // El modal deja inerte el resto de la página, pero no los avisos: tienen que seguir anunciándose.
      data-modal-keep=""
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[var(--radius-card)] border bg-paper px-4 py-3 shadow-[var(--shadow-float)] animate-toast-in",
            toneStyles[t.tone]
          )}
        >
          <Icon name={t.tone === "error" ? "alert" : t.tone === "success" ? "check" : "info"} className="mt-0.5 shrink-0" />
          <p className="flex-1 text-sm font-medium">{t.message}</p>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label={tc("closeNotice")}
            className="-mr-1 rounded p-0.5 text-ink-faint hover:text-ink"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
