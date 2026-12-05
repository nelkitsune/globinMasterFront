import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ButtonLink, Icon, type IconName } from "@/components/ui";

/** Ejemplo del gestor; el texto de cada fila está en home.sample.<key>. */
const SAMPLE_ORDER = [
  { key: "paladin", init: 21, hp: "34 / 38" },
  { key: "goblinBoss", init: 17, hp: "12 / 15", active: true },
  { key: "wizard", init: 14, hp: "19 / 22" },
  { key: "goblinArcher", init: 9, hp: "6 / 6" },
] as const;

/** Herramientas de la portada; título y texto en home.tools.<key>. */
const TOOLS: Array<{ href: string; key: string; icon: IconName; auth?: boolean }> = [
  { href: "/iniciativa", key: "initiative", icon: "swords" },
  { href: "/conjuros", key: "spells", icon: "sparkles" },
  { href: "/dotes", key: "feats", icon: "shield" },
  { href: "/reglas", key: "rules", icon: "book" },
  { href: "/campanas", key: "campaigns", icon: "flag", auth: true },
  { href: "/reglas-caseras", key: "homebrew", icon: "scroll", auth: true },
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

export default async function HomePage() {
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
            <ButtonLink href="/iniciativa" size="lg" icon="swords">
              {t("hero.openInitiative")}
            </ButtonLink>
            <ButtonLink href="/register" size="lg" variant="secondary">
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
        <ul className="mt-6 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.href} className="bg-paper">
              <Link href={tool.href} className="group flex h-full flex-col gap-3 p-6 transition-colors hover:bg-vellum">
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-moss-50 text-moss-700">
                    <Icon name={tool.icon} size={20} />
                  </span>
                  <span className="font-display text-xl font-bold group-hover:text-moss-700">{t(`tools.${tool.key}.title`)}</span>
                </span>
                <span className="text-ink-soft">{t(`tools.${tool.key}.text`)}</span>
                {tool.auth ? <span className="mt-auto text-sm text-ink-faint">{t("requiresAccount")}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
