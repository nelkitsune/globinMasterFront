import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getTranslations } from "next-intl/server";
import { BookIntroView } from "@/components/codex/BookIntroView";
import { SKILLS_INTRO, editionBySlug } from "@/lib/codex/editions";
import { serverGet } from "@/lib/serverApi";
import type { BookSection } from "@/types/codex";

type Props = { params: Promise<{ edicion: string }> };

const load = cache(() => serverGet<BookSection>(`/api/codex/sections/${SKILLS_INTRO}`));

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("codex.skillsIntro");
  return { title: t("title"), description: t("description") };
}

/** Introducción del capítulo de habilidades del libro básico. Solo existe en PF1. */
export default async function HabilidadesIntroduccionPage({ params }: Props) {
  const edition = editionBySlug((await params).edicion);
  if (edition?.code !== "PF1E") notFound();
  return <BookIntroView kind="skills" initial={await load()} />;
}
