import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader, TileGrid } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("libraryPage");
  return { title: t("pfTitle") };
}

export default async function PathfinderPage() {
  const t = await getTranslations("libraryPage");
  return (
    <>
      <PageHeader
        title={t("pfTitle")}
        description={t("pfDescription")}
        back={{ href: ROUTES.library.index, label: t("title") }}
      />
      <TileGrid
        items={[
          { href: ROUTES.pf.rules, icon: "book", title: t("rules.title"), text: t("rules.text") },
          { href: ROUTES.pf.feats, icon: "shield", title: t("feats.title"), text: t("feats.text") },
          { href: ROUTES.pf.spells, icon: "sparkles", title: t("spells.title"), text: t("spells.text") },
        ]}
      />
    </>
  );
}
