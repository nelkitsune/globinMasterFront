import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui";
import { GestorIniciativa } from "@/components/initiative/GestorIniciativa";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("initiative");
  return { title: t("title") };
}

export default async function IniciativaPage() {
  const t = await getTranslations("initiative");
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
      />
      <GestorIniciativa />
    </>
  );
}
