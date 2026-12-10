"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { getSpellClasses, searchSpells } from "@/api/spellsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { EmptyState, ErrorState, Icon, PageHeader, SearchInput, Skeleton } from "@/components/ui";
import { SpellList } from "@/components/spells/SpellList";
import { ROUTES } from "@/lib/routes";

export default function ConjurosPage() {
  const t = useTranslations("spells");
  const tn = useTranslations("nav");
  const [query, setQuery] = useState("");
  const q = useDebouncedValue(query.trim(), 300);
  const classes = useAsync(getSpellClasses, []);
  const results = useAsync(() => searchSpells(q), [q], { enabled: q.length >= 2 });

  return (
    <>
      <PageHeader
        back={{ href: ROUTES.library.pathfinder, label: tn("pathfinder") }}
        title={t("title")}
        description={t("indexDescription")}
      />

      <SearchInput
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("searchPlaceholder")}
        aria-label={t("searchLabel")}
        className="max-w-xl"
      />

      <div className="mt-8">
        {q.length >= 2 ? (
          results.loading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : results.error ? (
            <ErrorState message={results.error} onRetry={results.reload} />
          ) : (results.data?.items ?? []).length === 0 ? (
            <EmptyState icon="search" title={t("noMatch", { q })} description={t("noMatchHint")} />
          ) : (
            <>
              <p className="mb-3 text-sm text-ink-faint" role="status">
                {results.data!.total > results.data!.items.length
                  ? t("resultsLimited", { shown: results.data!.items.length, total: results.data!.total })
                  : t("results", { count: results.data!.items.length })}
              </p>
              <SpellList spells={results.data!.items} />
            </>
          )
        ) : (
          <section aria-labelledby="clases">
            <h2 id="clases" className="mb-4 text-2xl font-semibold">
              {t("casterClasses")}
            </h2>
            {classes.loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : classes.error ? (
              <ErrorState message={classes.error} onRetry={classes.reload} />
            ) : (classes.data ?? []).length === 0 ? (
              <EmptyState icon="sparkles" title={t("noClasses")} />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {classes.data!.map((spellClass) => (
                  <li key={spellClass.id ?? spellClass.code}>
                    <Link
                      href={ROUTES.pf.spellClass(spellClass.id)}
                      className="group flex items-center justify-between rounded-[var(--radius-card)] border border-line bg-paper px-5 py-4 transition-colors hover:border-moss-400 hover:bg-vellum"
                    >
                      <span className="font-display text-xl font-bold group-hover:text-moss-700">{spellClass.name}</span>
                      <Icon name="chevronRight" className="text-ink-faint group-hover:text-moss-700" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}
