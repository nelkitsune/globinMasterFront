import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getTranslations } from "next-intl/server";
import { BookIntroView } from "@/components/codex/BookIntroView";
import { FEATS_INTRO, editionBySlug } from "@/lib/codex/editions";
import { serverGet } from "@/lib/serverApi";
import type { BookSection } from "@/types/codex";

type Props = { params: Promise<{ edicion: string }> };

const load = cache(() => serverGet<BookSection>(`/api/codex/sections/${FEATS_INTRO}`));

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("codex.featsIntro");
  return { title: t("title"), description: t("description") };
}

/** Introducción del capítulo de dotes del libro básico, con la Tabla 5-1. Solo existe en PF1. */
export default async function DotesIntroduccionPage({ params }: Props) {
  const edition = editionBySlug((await params).edicion);
  if (edition?.code !== "PF1E") notFound();
  return <BookIntroView kind="feats" initial={await load()} />;
}
