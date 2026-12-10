"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { listRules } from "@/api/rulesApi";
import type { RuleResponse } from "@/types/rules";
import { useAsync } from "@/hooks/useAsync";
import { cn } from "@/lib/cn";
import { Button, EmptyState, ErrorState, Icon, PageHeader, SearchInput, Skeleton } from "@/components/ui";
import { normalizeSearch } from "@/lib/text";
import { ROUTES } from "@/lib/routes";


/** Clave interna para las reglas que no indican apartado. */
const NO_SECTION = "";

type Section = { key: string; rules: RuleResponse[] };

/** Agrupa las reglas por apartado (campo `books`), con apartados y reglas en orden alfabético. */
function groupBySection(rules: RuleResponse[], locale: string): Section[] {
  const map = new Map<string, RuleResponse[]>();
  for (const rule of rules) {
    const key = rule.books?.trim() || NO_SECTION;
    map.set(key, [...(map.get(key) ?? []), rule]);
  }
  return [...map.entries()]
    .map(([key, list]) => ({ key, rules: list.sort((a, b) => a.name.localeCompare(b.name, locale)) }))
    .sort((a, b) => (a.key === NO_SECTION ? 1 : b.key === NO_SECTION ? -1 : a.key.localeCompare(b.key, locale)));
}

function RuleCard({ rule }: { rule: RuleResponse }) {
  return (
    <Link
      href={ROUTES.pf.rule(rule.id)}
      className="group flex h-full items-center gap-3 rounded-[var(--radius-control)] border border-line bg-paper px-4 py-3 transition-colors hover:border-moss-400 hover:bg-vellum"
    >
      <span className="min-w-0 flex-1">
        <span lang={rule.contentLocale} className="block truncate font-display text-lg font-bold leading-tight group-hover:text-moss-700">
          {rule.name}
        </span>
        {rule.alternateName && rule.alternateName !== rule.name ? (
          <span className="block truncate text-sm italic text-ink-faint">{rule.alternateName}</span>
        ) : null}
      </span>
      <Icon name="chevronRight" size={18} className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-moss-700" />
    </Link>
  );
}

export default function ReglasPage() {
  const t = useTranslations("rules");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const rules = useAsync(() => listRules(), []);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);

  const sections = useMemo(() => groupBySection(rules.data ?? [], locale), [rules.data, locale]);

  const visible = useMemo(() => {
    const term = normalizeSearch(query.trim());
    return sections
      .filter((s) => active === null || s.key === active)
      .map((s) => ({
        ...s,
        rules: term
          ? s.rules.filter((r) => normalizeSearch(`${r.name} ${r.alternateName ?? ""} ${r.description}`).includes(term))
          : s.rules,
      }))
      .filter((s) => s.rules.length > 0);
  }, [sections, query, active]);

  const sectionName = (key: string) => (key === NO_SECTION ? t("otherSection") : key);
  const total = visible.reduce((n, s) => n + s.rules.length, 0);
  const hasFilters = active !== null || query.trim().length > 0;

  return (
    <>
      <PageHeader back={{ href: ROUTES.library.pathfinder, label: tn("pathfinder") }} title={t("title")} description={t("indexDescription")} />

      <div className="mb-8 flex flex-col gap-4">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
          className="max-w-xl"
        />
        {sections.length > 1 ? (
          <div role="group" aria-label={t("sectionsLabel")} className="flex flex-wrap items-center gap-1.5">
            {sections.map((s) => {
              const on = active === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(on ? null : s.key)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors",
                    on ? "border-moss-600 bg-moss-600 text-vellum" : "border-line-strong bg-paper text-ink-soft hover:border-moss-400"
                  )}
                >
                  {on ? <Icon name="check" size={14} /> : null}
                  {sectionName(s.key)}
                  <span className={cn("tabular text-xs font-normal", on ? "text-vellum/80" : "text-ink-faint")}>{s.rules.length}</span>
                </button>
              );
            })}
            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setActive(null);
                  setQuery("");
                }}
              >
                {t("clearFilters")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {rules.loading ? (
        <div className="flex flex-col gap-8">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i}>
              <Skeleton className="mb-4 h-7 w-64" />
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, j) => <Skeleton key={j} className="h-14" />)}
              </div>
            </div>
          ))}
        </div>
      ) : rules.error ? (
        <ErrorState message={rules.error} onRetry={rules.reload} />
      ) : total === 0 ? (
        <EmptyState icon={query ? "search" : "book"} title={query ? t("noMatch", { q: query.trim() }) : t("empty")} />
      ) : (
        <div className="flex flex-col gap-10">
          {visible.map((s) => (
            <section key={s.key} aria-labelledby={`apartado-${s.key || "otros"}`}>
              <header className="mb-4 flex items-baseline gap-3 border-b border-line pb-2">
                <h2 id={`apartado-${s.key || "otros"}`} className="font-display text-2xl font-bold">
                  {sectionName(s.key)}
                </h2>
                <span className="tabular text-sm text-ink-faint">{t("count", { count: s.rules.length })}</span>
              </header>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {s.rules.map((rule) => (
                  <li key={rule.id}>
                    <RuleCard rule={rule} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
