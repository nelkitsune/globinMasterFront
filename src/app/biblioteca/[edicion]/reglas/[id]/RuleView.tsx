"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/config";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { getCodexRule } from "@/api/codexApi";
import { getRule } from "@/api/rulesApi";
import type { RuleResponse } from "@/types/rules";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, Badge, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { EditionBadge, RuleStats, SourceList } from "@/components/codex/CodexBits";
import { ROUTES } from "@/lib/routes";
import type { CodexRule } from "@/types/codex";

/**
 * Ficha de una regla: categoría, bonificador o precio y nivel de lanzador al principio (aptitudes de armas
 * y armaduras), el texto y las fuentes. La página de servidor le pasa todo ya cargado; si no pudo, se carga acá.
 */
export function RuleView({
  id,
  slug,
  initialRule,
  initialCodex,
}: {
  id: number;
  slug: string;
  initialRule?: RuleResponse;
  initialCodex?: CodexRule;
}) {
  const validId = Number.isInteger(id) && id > 0;
  const t = useTranslations("rules");
  const tc = useTranslations("content");
  const listHref = ROUTES.codex.list(slug, "rules");
  // Idioma elegido con el botón ES/EN; sin elegir, el de la interfaz.
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const rule = useAsync(() => getRule(id, { lang }), [id, lang], { enabled: validId, initialData: initialRule });
  const codex = useAsync(() => getCodexRule(id), [id], { enabled: validId, initialData: initialCodex });

  if (!validId || rule.status === 404) {
    return (
      <EmptyState
        icon="book"
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={<ButtonLink href={listHref}>{t("viewAll")}</ButtonLink>}
        className="my-12"
      />
    );
  }

  const r = rule.data;
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={r?.isCustom ? ROUTES.library.homebrew : listHref} label={r?.isCustom ? t("homebrewContent") : t("title")} />
      {rule.loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-48" />
        </div>
      ) : rule.error ? (
        <ErrorState message={rule.error} onRetry={rule.reload} />
      ) : r ? (
        <article lang={r.contentLocale} className="rounded-[var(--radius-card)] border border-line bg-paper">
          <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold sm:text-4xl">{r.name}</h1>
                {r.alternateName && r.alternateName !== r.name ? <p className="mt-1 italic text-ink-faint">{r.alternateName}</p> : null}
              </div>
              <div className="flex items-center gap-2">
                <EditionBadge edition={codex.data?.edition ?? r.edition} />
                <Badge tone={r.isCustom ? "brass" : "moss"}>{r.isCustom ? t("homebrew") : tc("official")}</Badge>
              </div>
            </div>
            <ContentLanguageToggle item={r} onChange={setLang} className="mt-4" />
          </header>
          {codex.data ? <RuleStats rule={codex.data} /> : null}
          <div className="px-5 py-6 sm:px-8">
            <p className="prose-rules text-[1.05rem]">{r.description}</p>
          </div>
          {!r.isCustom && codex.data ? (
            <SourceList sources={codex.data.sources} edition={codex.data.edition} />
          ) : r.pages || r.books ? (
            // En las caseras, libro y páginas los escribe el autor.
            <p className="border-t border-line px-5 py-4 text-sm text-ink-faint sm:px-8">
              {t("reference", { ref: [r.books, r.pages && t("page", { page: r.pages })].filter(Boolean).join(", ") })}
            </p>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
