"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { searchCodex } from "@/api/codexApi";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/cn";
import type { CodexSpell } from "@/types/codex";
import { Alert, SearchInput, Spinner } from "@/components/ui";

const PAGE = 8;

/** Niveles por clase, como en la ficha: "Mag 3, Hcr 3". */
function levels(spell: CodexSpell): string {
  return spell.levels.map((l) => `${l.name} ${l.level}`).join(", ");
}

/**
 * Buscador de conjuros de la biblioteca (Codex de PF1) para pociones, pergaminos y varitas. Elegir uno lo deja
 * seleccionado sin salir del paso; el nivel, la clase y el alcance los toma el servidor.
 */
export function SpellPicker({ value, onChange, locale }: { value: CodexSpell | null; onChange: (spell: CodexSpell) => void; locale: string }) {
  const t = useTranslations("crafting.magic");
  const labelId = useId();
  const [q, setQ] = useState("");
  const [spells, setSpells] = useState<CodexSpell[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) {
      setSpells([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      searchCodex("spells", { q: text, edition: "PF1E", size: String(PAGE) })
        .then((page) => !cancelled && setSpells(page.items))
        .catch((err) => !cancelled && setError(getErrorMessage(err)))
        .finally(() => !cancelled && setLoading(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, locale]);

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={`${labelId}-q`} className="text-sm font-semibold text-ink">{t("spellSearch")}</label>
      <SearchInput id={`${labelId}-q`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("spellPlaceholder")} autoComplete="off" />
      {value ? (
        <p className="text-sm text-ink-soft">
          {t("spellSelected")} <strong className="text-ink">{value.name}</strong>
          {value.levels.length > 0 ? <span className="text-ink-faint"> ({levels(value)})</span> : null}
        </p>
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <Spinner /> : null}
      {!loading && q.trim().length >= 2 && spells.length === 0 && !error ? <p className="text-sm text-ink-faint">{t("noSpells")}</p> : null}
      {spells.length > 0 ? (
        <div role="radiogroup" aria-label={t("spellResults")} className="flex flex-col divide-y divide-line rounded-[var(--radius-control)] border border-line">
          {spells.map((s) => {
            const selected = value?.id === s.id;
            return (
              <div key={s.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChange(s)}
                  className={cn(
                    "flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss-200",
                    selected ? "bg-moss-50 font-semibold text-moss-800" : "hover:bg-parchment"
                  )}
                >
                  <span className="min-w-0">{s.name}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{levels(s)}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
