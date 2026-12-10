import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoon, PageHeader } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("libraryPage");
  return { title: t("others.title") };
}

/** Sistema sin contenido todavía: la biblioteca ya tiene su lugar para sumarlo. */
export default async function OtrosSistemasPage() {
  const t = await getTranslations("libraryPage");
  const soon = await getTranslations("comingSoon");
  return (
    <>
      <PageHeader title={t("others.title")} back={{ href: ROUTES.library.index, label: t("title") }} />
      <ComingSoon
        icon="sparkles"
        badge={soon("badge")}
        title={soon("others.title")}
        text={soon("others.text")}
        backHref={ROUTES.library.index}
        backLabel={soon("backToLibrary")}
      />
    </>
  );
}
