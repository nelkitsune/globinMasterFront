"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { searchCodex } from "@/api/codexApi";
import { getErrorMessage } from "@/lib/errors";
import { CRAFTABLE_CATEGORIES } from "@/lib/crafting/form";
import { cn } from "@/lib/cn";
import type { CodexItem } from "@/types/codex";
import { Alert, SearchInput, Spinner } from "@/components/ui";

const PAGE = 8;

/** Precio de la biblioteca (pc) en po, para la lista. */
function gp(cp: number | null, locale: string): string {
  if (cp === null) return "—";
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-AR", { maximumFractionDigits: 2 }).format(cp / 100);
}

/**
 * Buscador de objetos de la biblioteca (Codex de PF1) que se pueden fabricar con Artesanía. La lista es un
 * grupo de opciones: elegir uno lo deja seleccionado sin salir del paso.
 */
export function ItemPicker({ value, onChange, locale, categories = CRAFTABLE_CATEGORIES, subtype, label }: {
  value: CodexItem | null;
  onChange: (item: CodexItem) => void;
  locale: string;
  /** Categorías de la biblioteca que se ofrecen (por defecto, las que se fabrican con Artesanía). */
  categories?: string[];
  subtype?: string;
  label?: string;
}) {
  const t = useTranslations("crafting");
  const labelId = useId();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<CodexItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      const params: Record<string, string | string[]> = { q: text, edition: "PF1E", size: String(PAGE), category: categories };
      if (subtype) params.subtype = subtype;
      searchCodex("items", params)
        .then((page) => !cancelled && setItems(page.items))
        .catch((err) => !cancelled && setError(getErrorMessage(err)))
        .finally(() => !cancelled && setLoading(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- las categorías llegan como literal en cada render
  }, [q, locale, subtype, categories.join(",")]);

  return (
    <div className="flex flex-col gap-3">
      <label id={labelId} htmlFor={`${labelId}-q`} className="text-sm font-semibold text-ink">
        {label ?? t("item.searchLabel")}
      </label>
      <SearchInput
        id={`${labelId}-q`}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("item.searchPlaceholder")}
        autoComplete="off"
      />
      {value ? (
        <p className="text-sm text-ink-soft">
          {t("item.selected")} <strong className="text-ink">{value.head.name}</strong> ({gp(value.priceCp, locale)} {t("gp")})
        </p>
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <Spinner /> : null}
      {!loading && q.trim().length >= 2 && items.length === 0 && !error ? <p className="text-sm text-ink-faint">{t("item.noResults")}</p> : null}
      {items.length > 0 ? (
        <div role="radiogroup" aria-label={t("item.results")} className="flex flex-col divide-y divide-line rounded-[var(--radius-control)] border border-line">
          {items.map((item) => {
            const selected = value?.head.id === item.head.id;
            return (
              <div key={item.head.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChange(item)}
                  className={cn(
                    "flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss-200",
                    selected ? "bg-moss-50 font-semibold text-moss-800" : "hover:bg-parchment"
                  )}
                >
                  <span className="min-w-0">
                    {item.head.name}
                    {item.subtype ? <span className="text-ink-faint">{` · ${item.subtype.name}`}</span> : null}
                  </span>
                  <span className="shrink-0 tabular-nums text-ink-soft">
                    {gp(item.priceCp, locale)} {t("gp")}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
