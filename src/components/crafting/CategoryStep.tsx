"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui";

/** Los venenos y los materiales especiales van dentro de «Objeto mundano» (se fabrican con Artesanía). */
export type CraftCategory = "mundane" | "magic" | "repair" | "cursed";

/** Categorías del paso 1. */
const CATEGORIES: { key: CraftCategory; ready: boolean }[] = [
  { key: "mundane", ready: true },
  { key: "magic", ready: true },
  { key: "repair", ready: true },
  { key: "cursed", ready: true },
];

export function Radio({ name, value, checked, onChange, label, hint, disabled }: {
  name: string; value: string; checked: boolean; onChange: (v: string) => void; label: string; hint?: string; disabled?: boolean;
}) {
  return (
    <label className={`flex items-start gap-2.5 text-sm ${disabled ? "cursor-not-allowed text-ink-faint" : "cursor-pointer"}`}>
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onChange(value)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-moss-600" />
      <span>
        <span className="font-medium">{label}</span>
        {hint ? <span className="block text-ink-faint">{hint}</span> : null}
      </span>
    </label>
  );
}

/** Paso 1 de los asistentes: qué se fabrica. Cambiar de categoría cambia de asistente. */
export function CategoryStep({ value, onChange }: { value: CraftCategory; onChange: (c: CraftCategory) => void }) {
  const t = useTranslations("crafting");
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm text-ink-soft">{t("category.legend")}</legend>
      {CATEGORIES.map((c) => (
        <div key={c.key} className="flex items-center gap-2">
          <Radio name="categoria" value={c.key} checked={c.key === value} onChange={(v) => onChange(v as CraftCategory)}
            disabled={!c.ready} label={t(`category.${c.key}`)} hint={t(`category.${c.key}Hint`)} />
          {!c.ready ? <Badge>{t("comingSoon")}</Badge> : null}
        </div>
      ))}
    </fieldset>
  );
}
