"use client";

import Link from "next/link";
import { useState } from "react";
import { getSpellClasses, searchSpells } from "@/api/spellsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { EmptyState, ErrorState, Icon, PageHeader, SearchInput, Skeleton } from "@/components/ui";
import { SpellList } from "@/components/spells/SpellList";

export default function ConjurosPage() {
  const [query, setQuery] = useState("");
  const q = useDebouncedValue(query.trim(), 300);
  const classes = useAsync(getSpellClasses, []);
  const results = useAsync(() => searchSpells(q), [q], { enabled: q.length >= 2 });

  return (
    <>
      <PageHeader
        title="Conjuros"
        description="Elegí una clase lanzadora para ver sus conjuros por nivel, o buscá uno por nombre."
      />

      <SearchInput
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar conjuro por nombre…"
        aria-label="Buscar conjuro por nombre"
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
          ) : (results.data ?? []).length === 0 ? (
            <EmptyState icon="search" title={`Ningún conjuro coincide con “${q}”`} description="Probá con otra palabra o revisá la ortografía." />
          ) : (
            <>
              <p className="mb-3 text-sm text-ink-faint">
                {results.data!.length} {results.data!.length === 1 ? "resultado" : "resultados"}
              </p>
              <SpellList spells={results.data!} />
            </>
          )
        ) : (
          <section aria-labelledby="clases">
            <h2 id="clases" className="mb-4 text-2xl font-semibold">
              Clases lanzadoras
            </h2>
            {classes.loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : classes.error ? (
              <ErrorState message={classes.error} onRetry={classes.reload} />
            ) : (classes.data ?? []).length === 0 ? (
              <EmptyState icon="sparkles" title="Todavía no hay clases cargadas" />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {classes.data!.map((spellClass) => (
                  <li key={spellClass.id ?? spellClass.code}>
                    <Link
                      href={`/conjuros/clase/${spellClass.id}`}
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
