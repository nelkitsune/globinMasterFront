"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { searchCodex } from "@/api/codexApi";
import { listMundaneItems } from "@/api/craftingApi";
import { getErrorMessage } from "@/lib/errors";
import { CRAFTABLE_CATEGORIES } from "@/lib/crafting/form";
import { cn } from "@/lib/cn";
import type { CodexItem } from "@/types/codex";
import type { CatalogGroup } from "@/types/crafting";
import { Alert, Button, Field, Pagination, SearchInput, Select, Spinner } from "@/components/ui";

const PAGE = 8;
/** Objetos por página en la lista para explorar. */
export const BROWSE_PAGE = 20;

/** Precio de la biblioteca (pc) en po, para la lista. */
function gp(cp: number | null, locale: string): string {
  if (cp === null) return "—";
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-AR", { maximumFractionDigits: 2 }).format(cp / 100);
}

type PickerProps = {
  value: CodexItem | null;
  onChange: (item: CodexItem) => void;
  locale: string;
  /** Categorías de la biblioteca que se ofrecen (por defecto, las que se fabrican con Artesanía). */
  categories?: string[];
  subtype?: string;
  label?: string;
  /**
   * Lista para explorar (objetos mundanos): aparece sin escribir nada, con grupos (Armas, Alquimia, Venenos…) y
   * subgrupos que arma el servidor. El nombre filtra la lista. Sin esto, es un buscador que pide 2 letras.
   */
  browse?: boolean;
};

/**
 * Buscador de objetos de la biblioteca (Codex de PF1) que se pueden fabricar con Artesanía. La lista es un
 * grupo de opciones: elegir uno lo deja seleccionado sin salir del paso.
 */
export function ItemPicker(props: PickerProps) {
  return props.browse ? <ItemBrowser {...props} /> : <ItemSearch {...props} />;
}

function ItemSearch({ value, onChange, locale, categories = CRAFTABLE_CATEGORIES, subtype, label }: PickerProps) {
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
      <Selected value={value} locale={locale} />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <Spinner /> : null}
      {!loading && q.trim().length >= 2 && items.length === 0 && !error ? <p className="text-sm text-ink-faint">{t("item.noResults")}</p> : null}
      <ResultList items={items} value={value} onChange={onChange} locale={locale} />
    </div>
  );
}

function ItemBrowser({ value, onChange, locale, label }: PickerProps) {
  const t = useTranslations("crafting");
  const tc = useTranslations("crafting.catalog");
  const labelId = useId();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [sub, setSub] = useState("");
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<CodexItem[]>([]);
  const [total, setTotal] = useState(0);
  const [all, setAll] = useState(0);
  const [groups, setGroups] = useState<CatalogGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // El nombre filtra con una pausa, para no pedir una página por tecla.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(q.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listMundaneItems({ group: group || undefined, sub: sub || undefined, q: query || undefined, page, size: BROWSE_PAGE })
      .then((r) => {
        if (cancelled) return;
        setItems(r.items);
        setTotal(r.total);
        setAll(r.all);
        setGroups(r.groups);
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [group, sub, query, page, locale]);

  const chooseGroup = (code: string) => {
    if (code === group) return;
    setGroup(code);
    setSub("");
    setPage(0);
  };
  // Al cambiar de página, la lista vuelve a verse desde el principio (la paginación queda abajo).
  const goToPage = (n: number) => {
    setPage(n);
    topRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  };
  const current = groups.find((g) => g.code === group) ?? null;
  // Se ofrecen los grupos con objetos (con la búsqueda aplicada) y siempre el elegido.
  const shown = groups.filter((g) => g.count > 0 || g.code === group);

  return (
    <div ref={topRef} className="flex scroll-mt-24 flex-col gap-3">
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
      {groups.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label={tc("groupsLabel")}>
          <li>
            <Button size="sm" variant={group === "" ? "primary" : "secondary"} aria-pressed={group === ""} onClick={() => chooseGroup("")}>
              {tc("all")} <span className="tabular-nums opacity-80">{all}</span>
            </Button>
          </li>
          {shown.map((g) => (
            <li key={g.code}>
              <Button size="sm" variant={group === g.code ? "primary" : "secondary"} aria-pressed={group === g.code} onClick={() => chooseGroup(g.code)}>
                {g.name} <span className="tabular-nums opacity-80">{g.count}</span>
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {current && current.subs.length > 0 ? (
        <Field label={tc("subLabel")} className="sm:max-w-xs">
          {(p) => (
            <Select id={p.id} value={sub} onChange={(e) => { setSub(e.target.value); setPage(0); }}>
              <option value="">{tc("subAll")}</option>
              {current.subs.map((s) => <option key={s.code} value={s.code}>{s.name} ({s.count})</option>)}
            </Select>
          )}
        </Field>
      ) : null}
      <Selected value={value} locale={locale} />
      {error ? <Alert tone="error">{error}</Alert> : null}
      <p className="text-sm text-ink-soft" aria-live="polite">
        {loading ? tc("loading") : tc("count", { n: total })}
      </p>
      {!loading && items.length === 0 && !error ? <p className="text-sm text-ink-faint">{tc("empty")}</p> : null}
      <ResultList items={items} value={value} onChange={onChange} locale={locale} />
      <Pagination page={page} totalPages={Math.ceil(total / BROWSE_PAGE)} onChange={goToPage} disabled={loading} />
    </div>
  );
}

function Selected({ value, locale }: { value: CodexItem | null; locale: string }) {
  const t = useTranslations("crafting");
  if (!value) return null;
  return (
    <p className="text-sm text-ink-soft">
      {t("item.selected")} <strong className="text-ink">{value.head.name}</strong> ({gp(value.priceCp, locale)} {t("gp")})
    </p>
  );
}

function ResultList({ items, value, onChange, locale }: {
  items: CodexItem[];
  value: CodexItem | null;
  onChange: (item: CodexItem) => void;
  locale: string;
}) {
  const t = useTranslations("crafting");
  if (items.length === 0) return null;
  return (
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
  );
}
