"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { FEATS_PAGE_SIZE, getFeats, type FeatType } from "@/api/featsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { cn } from "@/lib/cn";
import { Button, EmptyState, ErrorState, Icon, PageHeader, Pagination, SearchInput, Skeleton } from "@/components/ui";
import { FEAT_TYPES, useFeatTypeLabel } from "@/components/feats/featDisplay";
import { ROUTES } from "@/lib/routes";

export default function DotesPage() {
  const t = useTranslations("feats");
  const tn = useTranslations("nav");
  const featTypeLabel = useFeatTypeLabel();
  const [query, setQuery] = useState("");
  const q = useDebouncedValue(query.trim(), 300);
  const [types, setTypes] = useState<FeatType[]>([]);
  const [page, setPage] = useState(0);

  // Al cambiar los filtros se vuelve a la primera página.
  useEffect(() => setPage(0), [q, types]);

  const feats = useAsync(() => getFeats(page, FEATS_PAGE_SIZE, types, q), [page, types, q]);

  const toggleType = (type: FeatType) =>
    setTypes((prev) => (prev.includes(type) ? prev.filter((x) => x !== type) : [...prev, type]));

  const hasFilters = types.length > 0 || q.length > 0;
  const list = feats.data?.content ?? [];

  return (
    <>
      <PageHeader back={{ href: ROUTES.library.pathfinder, label: tn("pathfinder") }} title={t("title")} description={t("indexDescription")} />

      <div className="mb-6 flex flex-col gap-4">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
          className="max-w-xl"
        />
        <div role="group" aria-label={t("filterByType")} className="flex flex-wrap items-center gap-1.5">
          {FEAT_TYPES.map((type) => {
            const active = types.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => toggleType(type)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors",
                  active ? "border-moss-600 bg-moss-600 text-vellum" : "border-line-strong bg-paper text-ink-soft hover:border-moss-400"
                )}
              >
                {active ? <Icon name="check" size={14} /> : null}
                {featTypeLabel(type)}
              </button>
            );
          })}
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setTypes([]);
                setQuery("");
              }}
            >
              {t("clearFilters")}
            </Button>
          ) : null}
        </div>
      </div>

      {feats.loading && !feats.data ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : feats.error ? (
        <ErrorState message={feats.error} onRetry={feats.reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon="search"
          title={t("noMatch")}
          description={t("noMatchHint")}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-faint">
            {t("count", { count: feats.data!.totalElements })}
          </p>
          <ul className={cn("grid gap-3 md:grid-cols-2 transition-opacity", feats.loading && "opacity-60")}>
            {list.map((feat) => (
              <li key={feat.id}>
                <Link
                  href={ROUTES.pf.feat(feat.id)}
                  className="group flex h-full flex-col gap-2 rounded-[var(--radius-card)] border border-line bg-paper p-5 transition-colors hover:border-moss-400 hover:bg-vellum"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span lang={feat.contentLocale} className="font-display text-xl font-bold group-hover:text-moss-700">{feat.name}</span>
                    {feat.tipo?.[0] ? <span className="shrink-0 text-sm italic text-ink-faint">{featTypeLabel(feat.tipo[0])}</span> : null}
                  </span>
                  <span className="line-clamp-2 text-ink-soft">{feat.description || feat.benefit}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination
            className="mt-8"
            page={page}
            totalPages={feats.data!.totalPages}
            onChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            disabled={feats.loading}
          />
        </>
      )}
    </>
  );
}
