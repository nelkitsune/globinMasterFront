import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ComingSoon, PageHeader } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("libraryPage");
  return { title: t("dnd.title") };
}

/** Sistema sin contenido todavía: la biblioteca ya tiene su lugar para sumarlo. */
export default async function DndPage() {
  const t = await getTranslations("libraryPage");
  const soon = await getTranslations("comingSoon");
  return (
    <>
      <PageHeader title={t("dnd.title")} back={{ href: ROUTES.library.index, label: t("title") }} />
      <ComingSoon
        icon="shield"
        badge={soon("badge")}
        title={soon("dnd.title")}
        text={soon("dnd.text")}
        backHref={ROUTES.library.index}
        backLabel={soon("backToLibrary")}
      />
    </>
  );
}
