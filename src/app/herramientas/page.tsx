import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui";
import { ToolCards } from "@/components/workspace/ToolCards";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("toolsPage");
  return { title: t("title") };
}

export default async function HerramientasPage() {
  const t = await getTranslations("toolsPage");
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <p className="mb-6 max-w-3xl text-ink-soft">{t("openModes")}</p>
      <ToolCards />
    </>
  );
}
