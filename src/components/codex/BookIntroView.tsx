"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/config";
import { getBookSection } from "@/api/codexApi";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { FEATS_INTRO, ITEMS_INTRO, SKILLS_INTRO } from "@/lib/codex/editions";
import { ROUTES } from "@/lib/routes";
import type { BookSection } from "@/types/codex";
import { BookBlocks } from "./BookBlocks";

/** Capítulos del libro básico con página de introducción. */
export type BookIntroKind = "skills" | "feats" | "items";

/** Sección de libro, vuelta a la lista y textos (`codex.<kind>Intro.*`) de cada introducción. */
export const BOOK_INTROS = {
  skills: { code: SKILLS_INTRO, back: ROUTES.pf.skills, ns: "skillsIntro" },
  feats: { code: FEATS_INTRO, back: ROUTES.pf.feats, ns: "featsIntro" },
  items: { code: ITEMS_INTRO, back: ROUTES.pf.items, ns: "itemsIntro" },
} as const;

/**
 * Introducción de un capítulo del libro básico: la de habilidades (rangos, pruebas, elegir 10 y 20, tablas 4-1
 * a 4-3), la de dotes (prerrequisitos, tipos y la Tabla 5-1, con cada fila enlazada a su dote) o la de equipo
 * (riqueza, armas, armaduras, bienes y servicios, con cada fila de las tablas 6-4, 6-6 y 6-9 enlazada a sus
 * objetos). Hoy existen
 * solo en español (el texto de Devir).
 */
export function BookIntroView({ kind, initial }: { kind: BookIntroKind; initial?: BookSection }) {
  const t = useTranslations("codex");
  const intro = BOOK_INTROS[kind];
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const section = useAsync(() => getBookSection(intro.code, lang), [intro.code, lang], { initialData: initial });
  const s = section.data;
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={intro.back} label={t(`kinds.${kind}`)} />
      {section.loading && !s ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-96" />
        </div>
      ) : section.status === 404 ? (
        <EmptyState icon="book" title={t(`${intro.ns}.missing`)} className="my-12" />
      ) : section.error && !s ? (
        <ErrorState message={section.error} onRetry={section.reload} />
      ) : s ? (
        <article lang={s.contentLocale} className="rounded-[var(--radius-card)] border border-line bg-paper">
          <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <p className="text-sm font-semibold uppercase tracking-wide text-ink-faint">{t(`${intro.ns}.kicker`)}</p>
            <h1 className="text-3xl font-bold sm:text-4xl">{s.title}</h1>
            <ContentLanguageToggle item={s} onChange={setLang} disabled={section.loading} className="mt-4" />
          </header>
          <div className="px-5 py-6 sm:px-8">
            <BookBlocks blocks={s.blocks} headingLevel={2} />
            {s.sourceText ? <p className="mt-4 text-xs text-ink-faint">{t("type.bookSource", { source: s.sourceText })}</p> : null}
          </div>
        </article>
      ) : null}
    </div>
  );
}
