import { getTranslations } from "next-intl/server";
import { PageHeader, TileGrid, type IconName } from "@/components/ui";
import { editionsOf, kindsOf, type CodexKind, type GameSystem } from "@/lib/codex/editions";
import { ROUTES } from "@/lib/routes";

/** Ícono de cada tipo en la portada. */
const KIND_ICON: Record<CodexKind, IconName> = {
  rules: "book",
  feats: "shield",
  spells: "sparkles",
  classes: "crown",
  races: "users",
  abilities: "flag",
  items: "swords",
  templates: "eye",
  tables: "dice",
  skills: "key",
};

/** Portada de un sistema en la biblioteca: cada edición con un acceso por cada tipo que tiene. */
export async function SystemPage({ system }: { system: GameSystem }) {
  const t = await getTranslations("libraryPage");
  const tx = await getTranslations("codex");
  return (
    <>
      <PageHeader
        title={tx(`systems.${system}`)}
        description={system === "pathfinder" ? tx("pathfinderIntro") : tx("dndIntro")}
        back={{ href: ROUTES.library.index, label: t("title") }}
      />
      {editionsOf(system).map((e) => (
        <section key={e.slug} aria-labelledby={`ed-${e.slug}`} className="mb-10">
          <h2 id={`ed-${e.slug}`} className="mb-4 text-2xl font-bold">{tx(`editions.${e.code}`)}</h2>
          <TileGrid
            headingLevel={3}
            items={(["rules", "feats", "spells", ...kindsOf(e.code).filter((k) => !["rules", "feats", "spells"].includes(k))] as CodexKind[]).map(
              (k) => ({ href: ROUTES.codex.list(e.slug, k), icon: KIND_ICON[k], title: t(`${k}.title`), text: t(`${k}.text`) })
            )}
          />
        </section>
      ))}
    </>
  );
}
