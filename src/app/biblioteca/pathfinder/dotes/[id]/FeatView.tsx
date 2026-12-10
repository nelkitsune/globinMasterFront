"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/config";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { getFeatById, type Feat } from "@/api/featsApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, Badge, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useFeatTypeLabel, usePrereqLabel } from "@/components/feats/featDisplay";
import { ROUTES } from "@/lib/routes";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line px-5 py-5 sm:px-8">
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      <div className="prose-rules text-[1.05rem] text-ink">{children}</div>
    </div>
  );
}

/** Ficha de una dote. La página de servidor le pasa la dote ya cargada; si no pudo, se carga acá. */
export function FeatView({ id, initialFeat }: { id: number; initialFeat?: Feat }) {
  const validId = Number.isInteger(id) && id > 0;
  const t = useTranslations("feats");
  const tc = useTranslations("content");
  const featTypeLabel = useFeatTypeLabel();
  const prereqLabel = usePrereqLabel();
  // Idioma elegido con el botón ES/EN; sin elegir, el de la interfaz.
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const feat = useAsync(() => getFeatById(id, { lang }), [id, lang], { enabled: validId, initialData: initialFeat });

  if (!validId || feat.status === 404) {
    return (
      <EmptyState
        icon="shield"
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={<ButtonLink href={ROUTES.pf.feats}>{t("viewAll")}</ButtonLink>}
        className="my-12"
      />
    );
  }

  const f = feat.data;
  const homebrew = f?.ownerUserId != null;

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={ROUTES.pf.feats} label={t("title")} />
      {feat.loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-64" />
        </div>
      ) : feat.error ? (
        <ErrorState message={feat.error} onRetry={feat.reload} />
      ) : f ? (
        <article lang={f.contentLocale} className="rounded-[var(--radius-card)] border border-line bg-paper">
          <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold sm:text-4xl">
                  {f.name}
                  {f.tipo?.[0] ? <span className="ml-2 text-2xl font-medium text-ink-faint">({featTypeLabel(f.tipo[0])})</span> : null}
                </h1>
                {f.alternateName && f.alternateName !== f.name ? <p className="mt-1 italic text-ink-faint">{f.alternateName}</p> : null}
              </div>
              <Badge tone={homebrew ? "brass" : "moss"}>{homebrew ? t("homebrew") : tc("official")}</Badge>
            </div>
            {f.description ? <p className="mt-3 text-lg italic text-ink-soft">{f.description}</p> : null}
            <ContentLanguageToggle item={f} onChange={setLang} className="mt-4" />
          </header>

          <div className="px-5 py-5 sm:px-8">
            <h2 className="mb-2 text-xl font-semibold">{t("prerequisites")}</h2>
            {f.prereqGroups && f.prereqGroups.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {f.prereqGroups.map((p, i) => (
                  <li key={i}>
                    {p.featId ? (
                      <Link
                        href={ROUTES.pf.feat(p.featId)}
                        className="inline-flex rounded-full border border-moss-200 bg-moss-50 px-3 py-1 text-sm font-semibold text-moss-800 hover:border-moss-400"
                      >
                        {prereqLabel(p)}
                      </Link>
                    ) : (
                      <span className="inline-flex rounded-full border border-line-strong bg-parchment px-3 py-1 text-sm font-semibold text-ink-soft">
                        {prereqLabel(p)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : f.prerequisitesText ? null : (
              <p className="text-ink-soft">{t("noPrerequisites")}</p>
            )}
            {f.prerequisitesText ? (
              <p className={f.prereqGroups && f.prereqGroups.length > 0 ? "mt-3 text-ink-soft" : "text-ink"}>{f.prerequisitesText}</p>
            ) : null}
          </div>

          <Block title={t("benefit")}>{f.benefit || "—"}</Block>
          {f.normal ? <Block title={t("normal")}>{f.normal}</Block> : null}
          {f.special ? <Block title={t("special")}>{f.special}</Block> : null}

          {f.source || (homebrew && f.ownerUsername) ? (
            <p className="border-t border-line px-5 py-4 text-sm text-ink-faint sm:px-8">
              {f.source ? tc("source", { source: f.source }) : null}
              {homebrew && f.ownerUsername ? `${f.source ? " · " : ""}${t("createdBy", { name: f.ownerUsername })}` : null}
            </p>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
