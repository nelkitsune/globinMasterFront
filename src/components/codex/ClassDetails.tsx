"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui";
import type { ClassExtra, ClassTrait, OptionGroup } from "@/types/codex";

const link = "text-moss-700 underline-offset-2 hover:underline";

/**
 * Rasgos de clase en el orden del libro (las clases que no están en el libro básico, en el de Foundry), cada
 * uno con su texto. Un rasgo sin traducción lleva el distintivo del idioma en que está.
 */
export function ClassTraits({ traits, abilityHref }: { traits: ClassTrait[]; abilityHref: (id: number) => string }) {
  const t = useTranslations("codex");
  const tt = useTranslations("codex.type");
  const ui = useLocale();
  return (
    <div className="space-y-5">
      {traits.map((trait) => {
        const foreign = trait.contentLocale !== ui;
        return (
          <article key={trait.id} lang={foreign ? trait.contentLocale : undefined}>
            <h3 className="flex flex-wrap items-baseline gap-x-2 font-semibold">
              <Link href={abilityHref(trait.id)} className={link}>
                {trait.name}
              </Link>
              {trait.abilityType ? <span className="text-sm font-normal text-ink-soft">({tt(`abilityTypeShort.${trait.abilityType}`)})</span> : null}
              <span className="text-sm font-normal text-ink-faint">{tt("fromLevel", { n: trait.level })}</span>
              {foreign ? (
                <Badge>
                  <span aria-hidden>{trait.contentLocale.toUpperCase()}</span>
                  <span className="sr-only">{t(`onlyInLocale.${trait.contentLocale}`)}</span>
                </Badge>
              ) : null}
            </h3>
            {trait.description ? <p className="prose-rules mt-1 text-sm">{trait.description}</p> : null}
          </article>
        );
      })}
    </div>
  );
}

const FAMILY_SECTIONS = ["SCHOOL", "DOMAIN", "SUBDOMAIN", "BLOODLINE", "MYSTERY"] as const;

/**
 * Opciones de la clase: familias (escuelas, dominios, linajes…) con su aptitud principal y sus poderes;
 * después, una lista por etiqueta (poderes de furia, talentos…) y las que no tienen etiqueta. Cada grupo
 * se despliega, porque algunas clases tienen cientos.
 */
export function ClassOptions({ groups, abilityHref }: { groups: OptionGroup[]; abilityHref: (id: number) => string }) {
  const t = useTranslations("codex.type");
  const sections = FAMILY_SECTIONS.map((s) => [s, groups.filter((g) => g.section === s)] as const).filter(([, g]) => g.length);
  const tags = groups.filter((g) => g.section === "TAG");
  const other = groups.find((g) => g.section === "OTHER");
  const items = (g: OptionGroup) => (
    <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
      {g.items.map((i) => (
        <li key={i.id}>
          <Link href={abilityHref(i.id)} className={link}>{i.name}</Link>
        </li>
      ))}
    </ul>
  );
  const summary = (name: string, n: number) => (
    <summary className="cursor-pointer py-1 font-semibold">
      {name} <span className="font-normal text-ink-faint">({n})</span>
    </summary>
  );
  return (
    <div className="space-y-6">
      {sections.map(([section, list]) => (
        <div key={section}>
          <h3 className="mb-2 font-semibold">{t(`families.${section}`)}</h3>
          <div className="space-y-1">
            {list.map((g) => (
              <details key={g.code} className="rounded border border-line px-3 py-1">
                {summary(g.name ?? g.code ?? "", g.items.length + (g.header ? 1 : 0))}
                {g.header ? (
                  <p className="mt-1 text-sm">
                    <Link href={abilityHref(g.header.id)} className={`${link} font-semibold`}>{g.header.name}</Link>
                  </p>
                ) : null}
                {g.items.length ? items(g) : null}
              </details>
            ))}
          </div>
        </div>
      ))}
      {tags.length || other ? (
        <div className="space-y-1">
          {tags.map((g) => (
            <details key={g.code} className="rounded border border-line px-3 py-1">
              {summary(g.name ?? g.code ?? "", g.items.length)}
              {items(g)}
            </details>
          ))}
          {other ? (
            <details className="rounded border border-line px-3 py-1">
              {summary(t("families.OTHER"), other.items.length)}
              {items(other)}
            </details>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Familiares del mago, como las tablas del libro básico (págs. 72-73). Solo llegan en español. */
export function FamiliarTables({ tables }: { tables: ClassExtra["bookTables"] }) {
  const t = useTranslations("codex.type.familiars");
  const familiars = tables.FAMILIARS ?? [];
  const abilities = tables.FAMILIAR_ABILITIES ?? [];
  const th = "py-1 pr-3 font-semibold";
  return (
    <div className="space-y-6">
      {familiars.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left font-semibold">{t("list")}</caption>
            <thead className="text-xs uppercase tracking-wide text-ink-faint">
              <tr>
                <th scope="col" className={th}>{t("familiar")}</th>
                <th scope="col" className={th}>{t("grants")}</th>
              </tr>
            </thead>
            <tbody>
              {familiars.map(([name, grant]) => (
                <tr key={name} className="border-t border-line align-top">
                  <th scope="row" className="py-1.5 pr-3 font-semibold">{name}</th>
                  <td className="py-1.5 pr-3">{grant}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(tables.FAMILIARS_NOTE ?? []).map(([note]) => (
            <p key={note} className="mt-2 text-xs text-ink-soft">{note}</p>
          ))}
        </div>
      ) : null}
      {abilities.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left font-semibold">{t("abilities")}</caption>
            <thead className="text-xs uppercase tracking-wide text-ink-faint">
              <tr>
                <th scope="col" className={th}>{t("masterLevel")}</th>
                <th scope="col" className={th}>{t("naturalArmor")}</th>
                <th scope="col" className={th}>{t("int")}</th>
                <th scope="col" className={th}>{t("special")}</th>
              </tr>
            </thead>
            <tbody>
              {abilities.map(([level, armor, int, special]) => (
                <tr key={level} className="border-t border-line align-top">
                  <th scope="row" className="py-1.5 pr-3 font-semibold">{level}</th>
                  <td className="py-1.5 pr-3 tabular-nums">{armor}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{int}</td>
                  <td className="py-1.5 pr-3">{special}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

/** Secretos del maestro del saber (pág. 391): nivel + modificador de Int, secreto y efecto, con la nota. */
export function LoremasterSecrets({ tables }: { tables: ClassExtra["bookTables"] }) {
  const t = useTranslations("codex.type.secrets");
  const rows = tables.LOREMASTER_SECRETS ?? [];
  const th = "py-1 pr-3 font-semibold";
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="mb-2 text-left font-semibold">{t("caption")}</caption>
        <thead className="text-xs uppercase tracking-wide text-ink-faint">
          <tr>
            <th scope="col" className={th}>{t("level")}</th>
            <th scope="col" className={th}>{t("secret")}</th>
            <th scope="col" className={th}>{t("effect")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([level, secret, effect]) => (
            <tr key={level} className="border-t border-line align-top">
              <td className="py-1.5 pr-3 tabular-nums">{level}</td>
              <th scope="row" className="py-1.5 pr-3 font-semibold">{secret}</th>
              <td className="py-1.5 pr-3">{effect}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {(tables.LOREMASTER_SECRETS_NOTE ?? []).map(([note]) => (
        <p key={note} className="mt-2 text-xs text-ink-soft">{note}</p>
      ))}
    </div>
  );
}
