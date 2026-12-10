"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { rollKey } from "@/lib/dice/localHistory";
import type { DiceRoll } from "@/types/dice";
import { Button, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { RollCard } from "./RollCard";

type Props = {
  items: DiceRoll[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  /** Filtros o acciones arriba de la lista. */
  toolbar?: ReactNode;
  note?: ReactNode;
};

export function RollHistory({ items, loading, loadingMore, error, hasMore, onLoadMore, onRetry, toolbar, note }: Props) {
  const t = useTranslations("dice");
  return (
    <section aria-labelledby="historial-tiradas" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="historial-tiradas" className="text-lg font-bold">{t("history")}</h2>
        {toolbar}
      </div>
      {note}
      {loading ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : error && items.length === 0 ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : items.length === 0 ? (
        <EmptyState icon="dice" headingLevel={3} title={t("emptyTitle")} description={t("emptyText")} />
      ) : (
        <>
          <ol className="flex flex-col gap-2" aria-live="polite" aria-relevant="additions">
            {items.map((r) => (
              <li key={rollKey(r)}>
                <RollCard roll={r} />
              </li>
            ))}
          </ol>
          {hasMore ? (
            <Button variant="secondary" size="sm" className="self-center" loading={loadingMore} onClick={onLoadMore}>
              {t("loadMore")}
            </Button>
          ) : null}
        </>
      )}
    </section>
  );
}
