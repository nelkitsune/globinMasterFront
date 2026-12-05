"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { listRules } from "@/api/rulesApi";
import { useAsync } from "@/hooks/useAsync";
import { EmptyState, ErrorState, Icon, PageHeader, SearchInput, Skeleton } from "@/components/ui";

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function ReglasPage() {
  const rules = useAsync(() => listRules(), []);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = normalize(query.trim());
    const list = [...(rules.data ?? [])].sort((a, b) => a.name.localeCompare(b.name, "es"));
    if (!term) return list;
    return list.filter((r) => normalize(`${r.name} ${r.originalName ?? ""} ${r.description}`).includes(term));
  }, [rules.data, query]);

  return (
    <>
      <PageHeader title="Reglas" description="Reglas oficiales para consultar durante la partida." />
      <SearchInput
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar en nombre o descripción…"
        aria-label="Buscar reglas"
        className="mb-6 max-w-xl"
      />

      {rules.loading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      ) : rules.error ? (
        <ErrorState message={rules.error} onRetry={rules.reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="book"
          title={query ? `Ninguna regla coincide con “${query}”` : "Todavía no hay reglas oficiales cargadas"}
        />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
          {filtered.map((rule) => (
            <li key={rule.id}>
              <Link href={`/reglas/${rule.id}`} className="group flex items-start gap-4 px-4 py-3.5 hover:bg-vellum sm:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold group-hover:text-moss-700">{rule.name}</span>
                  {rule.description ? <span className="line-clamp-2 block text-ink-soft">{rule.description}</span> : null}
                </span>
                {rule.pages || rule.books ? (
                  <span className="hidden shrink-0 text-sm text-ink-faint sm:block">{[rule.books, rule.pages].filter(Boolean).join(", ")}</span>
                ) : null}
                <Icon name="chevronRight" className="mt-1.5 shrink-0 text-ink-faint group-hover:text-moss-700" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
