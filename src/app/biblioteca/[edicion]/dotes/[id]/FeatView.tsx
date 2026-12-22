"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/config";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { getCodexFeat } from "@/api/codexApi";
import { getFeatById, type Feat } from "@/api/featsApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, Badge, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { EditionBadge, MissingValue, PrereqTree, SourceList } from "@/components/codex/CodexBits";
import { BookBlocks } from "@/components/codex/BookBlocks";
import { useFeatTypeLabel } from "@/components/feats/featDisplay";
import { featFieldBlocks } from "@/lib/codex/featText";
import { ROUTES } from "@/lib/routes";
import type { CodexFeatDetail } from "@/types/codex";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line px-5 py-5 sm:px-8">
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      <div className="prose-rules text-[1.05rem] text-ink">{children}</div>
    </div>
  );
}

/**
 * Texto de un campo. Si el libro trae tablas dentro de ese campo (Liderazgo, Familiar mejorado), se dibujan
 * como tablas después del párrafo que corresponde; si no, el texto va tal cual.
 */
function withTables(f: Feat, field: "benefit" | "normal" | "special") {
  const blocks = featFieldBlocks(f[field], f.bookTables, field);
  return blocks ? <BookBlocks blocks={blocks} /> : f[field];
}

/**
 * Ficha de una dote. Los prerrequisitos van como grupos (las alternativas se ven como "Cumplí uno de"),
 * con todos sus tipos, las dotes que la requieren y las fuentes. La página de servidor le pasa todo ya
 * cargado; si no pudo, se carga acá.
 */
export function FeatView({
  id,
  slug,
  initialFeat,
  initialCodex,
}: {
  id: number;
  slug: string;
  initialFeat?: Feat;
  initialCodex?: CodexFeatDetail;
}) {
  const validId = Number.isInteger(id) && id > 0;
  const t = useTranslations("feats");
  const tc = useTranslations("content");
  const tx = useTranslations("codex.prereqTree");
  const featTypeLabel = useFeatTypeLabel();
  const listHref = ROUTES.codex.list(slug, "feats");
  // Idioma elegido con el botón ES/EN; sin elegir, el de la interfaz.
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const feat = useAsync(() => getFeatById(id, { lang }), [id, lang], { enabled: validId, initialData: initialFeat });
  const codex = useAsync(() => getCodexFeat(id), [id], { enabled: validId, initialData: initialCodex });

  if (!validId || feat.status === 404) {
    return (
      <EmptyState
        icon="shield"
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={<ButtonLink href={listHref}>{t("viewAll")}</ButtonLink>}
        className="my-12"
      />
    );
  }

  const f = feat.data;
  const homebrew = f?.ownerUserId != null;
  const tree = f?.prereqTree ?? [];
  const tipos = f?.tipo ?? [];
  const requiredBy = codex.data?.requiredBy ?? [];
  const featHref = (featId: number) => ROUTES.codex.item(slug, "feats", featId);

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={listHref} label={t("title")} />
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
                  {tipos.length ? (
                    <span className="ml-2 text-2xl font-medium text-ink-faint">({tipos.map(featTypeLabel).join(", ")})</span>
                  ) : null}
                </h1>
                {f.alternateName && f.alternateName !== f.name ? <p className="mt-1 italic text-ink-faint">{f.alternateName}</p> : null}
              </div>
              <div className="flex items-center gap-2">
                <EditionBadge edition={codex.data?.item.edition ?? f.edition} />
                <Badge tone={homebrew ? "brass" : "moss"}>{homebrew ? t("homebrew") : tc("official")}</Badge>
              </div>
            </div>
            {f.description ? <p className="mt-3 text-lg italic text-ink-soft">{f.description}</p> : null}
            <ContentLanguageToggle item={f} onChange={setLang} className="mt-4" />
          </header>

          <div className="px-5 py-5 sm:px-8">
            <h2 className="mb-2 text-xl font-semibold">{t("prerequisites")}</h2>
            {tree.length > 0 ? (
              <PrereqTree groups={tree} hrefOf={featHref} />
            ) : f.prerequisitesText ? null : (
              <p className="text-ink-soft">{t("noPrerequisites")}</p>
            )}
            {f.prerequisitesText ? (
              <p className={tree.length > 0 ? "mt-3 text-sm text-ink-soft" : "text-ink"}>
                {tree.length > 0 ? <span className="font-semibold">{tx("text")}: </span> : null}
                {f.prerequisitesText}
              </p>
            ) : null}
          </div>

          <Block title={t("benefit")}>{f.benefit ? withTables(f, "benefit") : <MissingValue />}</Block>
          {f.normal ? <Block title={t("normal")}>{withTables(f, "normal")}</Block> : null}
          {f.special ? <Block title={t("special")}>{withTables(f, "special")}</Block> : null}

          {requiredBy.length > 0 ? (
            <div className="border-t border-line px-5 py-5 sm:px-8">
              <h2 className="mb-2 text-xl font-semibold">{tx("requiredBy")}</h2>
              <ul className="flex flex-wrap gap-2">
                {requiredBy.map((r) => (
                  <li key={r.id}>
                    <Link href={featHref(r.id)} className="inline-flex rounded-full border border-line-strong bg-paper px-3 py-1 text-sm font-semibold text-ink-soft hover:border-moss-400 hover:text-moss-800">
                      {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {!homebrew && codex.data ? (
            <SourceList sources={codex.data.item.sources} edition={codex.data.item.edition} />
          ) : f.source || (homebrew && f.ownerUsername) ? (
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
