import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getTranslations } from "next-intl/server";
import { BookIntroView } from "@/components/codex/BookIntroView";
import { ITEMS_INTRO, editionBySlug } from "@/lib/codex/editions";
import { serverGet } from "@/lib/serverApi";
import type { BookSection } from "@/types/codex";

type Props = { params: Promise<{ edicion: string }> };

const load = cache(() => serverGet<BookSection>(`/api/codex/sections/${ITEMS_INTRO}`));

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("codex.itemsIntro");
  return { title: t("title"), description: t("description") };
}

/** Introducción del capítulo de equipo del libro básico, con las tablas 6-1 a 6-9. Solo existe en PF1. */
export default async function ObjetosIntroduccionPage({ params }: Props) {
  const edition = editionBySlug((await params).edicion);
  if (edition?.code !== "PF1E") notFound();
  return <BookIntroView kind="items" initial={await load()} />;
}
