import { getTranslations } from "next-intl/server";
import { ButtonLink, Icon, TileGrid, type TileItem } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

/** Ejemplo del gestor; el texto de cada fila está en home.sample.<key>. */
const SAMPLE_ORDER = [
  { key: "paladin", init: 21, hp: "34 / 38" },
  { key: "goblinBoss", init: 17, hp: "12 / 15", active: true },
  { key: "wizard", init: 14, hp: "19 / 22" },
  { key: "goblinArcher", init: 9, hp: "6 / 6" },
] as const;

/** Accesos de la portada, de lo central (campañas) a lo secundario (biblioteca). */
const TOOLS: Array<{ href: string; key: string; icon: TileItem["icon"]; auth?: boolean }> = [
  { href: ROUTES.campaigns, key: "campaigns", icon: "flag", auth: true },
  { href: ROUTES.tools.initiative, key: "initiative", icon: "swords" },
  { href: ROUTES.tools.dice, key: "dice", icon: "dice" },
  { href: ROUTES.tools.crafting, key: "crafting", icon: "hammer" },
  { href: ROUTES.library.index, key: "library", icon: "book" },
  { href: ROUTES.library.homebrew, key: "homebrew", icon: "scroll", auth: true },
];

async function InitiativePreview() {
  const t = await getTranslations("home");
  return (
    <figure className="rounded-[var(--radius-dialog)] border border-line bg-paper p-2 shadow-[var(--shadow-float)]">
      <div className="flex items-center justify-between px-3 pb-2 pt-2">
        <p className="font-display text-lg font-bold">{t("sample.round", { n: 3 })}</p>
        <p className="text-sm text-ink-faint">{t("sample.encounter")}</p>
      </div>
      <ol className="flex flex-col gap-1">
        {SAMPLE_ORDER.map((row) => (
          <li
            key={row.key}
            aria-current={"active" in row ? "step" : undefined}
            className={
              "active" in row
                ? "flex items-center gap-3 rounded-[var(--radius-card)] border border-brass/50 bg-brass-soft px-3 py-2.5"
                : "flex items-center gap-3 rounded-[var(--radius-card)] px-3 py-2.5"
            }
          >
            <span
              className={
                "active" in row
                  ? "tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brass-deep font-bold text-vellum"
                  : "tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-parchment font-bold text-ink-soft"
              }
            >
              {row.init}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{t(`sample.${row.key}.name`)}</span>
              <span className="block text-sm text-ink-faint">{t(`sample.${row.key}.detail`)}</span>
            </span>
            <span className="tabular flex items-center gap-1.5 text-sm text-ink-soft">
              <Icon name="heart" size={14} className="text-blood" />
              {row.hp}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="sr-only">{t("sample.caption")}</figcaption>
    </figure>
  );
}

/** Portada para quien no inició sesión. Con sesión, la raíz muestra el dashboard. */
export async function Landing() {
  const t = await getTranslations("home");
  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
            {t("hero.title")}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-soft sm:text-xl">
            {t("hero.text")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={ROUTES.tools.initiative} size="lg" icon="swords">
              {t("hero.openInitiative")}
            </ButtonLink>
            <ButtonLink href={ROUTES.register} size="lg" variant="secondary">
              {t("hero.register")}
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-ink-faint">
            {t("hero.note")}
          </p>
        </div>
        <InitiativePreview />
      </section>

      <section aria-labelledby="herramientas">
        <h2 id="herramientas" className="text-3xl font-bold">
          {t("toolsTitle")}
        </h2>
        <TileGrid
          className="mt-6"
          headingLevel={3}
          items={TOOLS.map((tool) => ({
            href: tool.href,
            icon: tool.icon,
            title: t(`tools.${tool.key}.title`),
            text: t(`tools.${tool.key}.text`),
            note: tool.auth ? t("requiresAccount") : undefined,
          }))}
        />
      </section>
    </div>
  );
}
