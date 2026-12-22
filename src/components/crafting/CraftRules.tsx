"use client";

import { useTranslations } from "next-intl";
import { listCraftingRules } from "@/api/craftingApi";
import { useAsync } from "@/hooks/useAsync";
import type { CraftRule } from "@/types/crafting";
import { Badge, ErrorState, LoadingState } from "@/components/ui";

const STATUS_TONE: Record<CraftRule["status"], "moss" | "brass" | "neutral" | "blood"> = {
  VERIFIED: "moss",
  PUBLISHED: "moss",
  IN_REVIEW: "brass",
  PENDING_RESEARCH: "brass",
  OBSOLETE: "neutral",
};

/** Reglas que usa la herramienta, con libro, página, estado y versión. Las pendientes se ven, pero no se usan. */
export function CraftRules() {
  const t = useTranslations("crafting.rules");
  const rules = useAsync(() => listCraftingRules("PF1E"), []);
  if (rules.loading) return <LoadingState />;
  if (rules.error || !rules.data) return <ErrorState message={rules.error ?? ""} onRetry={rules.reload} />;

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-display text-xl font-bold">{t("title")}</h2>
      <p className="max-w-3xl text-sm text-ink-soft">{t("intro")}</p>
      <ul className="flex flex-col gap-3">
        {rules.data.map((r) => (
          <li key={r.code} className="rounded-[var(--radius-card)] border border-line bg-paper p-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="font-semibold text-ink">{r.name}</h3>
              <span className="font-mono text-xs text-ink-faint">{r.code} · v{r.version}</span>
              <Badge tone={STATUS_TONE[r.status]}>{t(`status.${r.status}`)}</Badge>
            </div>
            <p className="mt-1 text-sm">{r.summary}</p>
            {r.explanation ? <p className="mt-1 text-sm text-ink-soft">{r.explanation}</p> : null}
            <p className="mt-2 text-xs text-ink-faint">
              {r.sources.length > 0
                ? r.sources.map((s) => t("source", { book: s.bookTitle, pages: s.pages ?? "—" })).join(" · ")
                : t("noSource")}
              {r.decision ? ` · ${t("decision", { text: r.decision })}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
