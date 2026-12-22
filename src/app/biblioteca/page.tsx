import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader, TileGrid } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("libraryPage");
  return { title: t("title") };
}

/** Índice de la biblioteca: un acceso por sistema de rol, más el contenido casero del usuario. */
export default async function BibliotecaPage() {
  const t = await getTranslations("libraryPage");
  const soon = await getTranslations("comingSoon");
  const home = await getTranslations("home");
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <section aria-labelledby="sistemas">
        <h2 id="sistemas" className="mb-4 text-2xl font-bold">{t("systems")}</h2>
        <TileGrid
          headingLevel={3}
          items={[
            { href: ROUTES.library.pathfinder, icon: "book", title: t("pathfinder.title"), text: t("pathfinder.text"), note: t("pathfinder.edition") },
            { href: ROUTES.library.dnd, icon: "shield", title: t("dnd.title"), text: t("dnd.text"), note: t("dnd.edition") },
            { href: ROUTES.library.others, icon: "sparkles", title: t("others.title"), text: t("others.text"), badge: soon("badge") },
          ]}
        />
      </section>
      <section aria-labelledby="tu-contenido" className="mt-10">
        <h2 id="tu-contenido" className="mb-4 text-2xl font-bold">{t("yours")}</h2>
        <TileGrid
          headingLevel={3}
          columns={2}
          items={[
            { href: ROUTES.library.homebrew, icon: "scroll", title: t("homebrew.title"), text: t("homebrew.text"), note: home("requiresAccount") },
          ]}
        />
      </section>
    </>
  );
}
