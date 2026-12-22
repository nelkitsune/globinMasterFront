"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useFeatTypeLabel } from "@/components/feats/featDisplay";
import { Badge } from "@/components/ui";
import type { AppLocale } from "@/i18n/config";
import type {
  CodexAbility,
  CodexClass,
  CodexFeat,
  CodexItem,
  CodexRace,
  CodexRule,
  CodexSkill,
  CodexSpell,
  CodexTable,
  CodexTemplate,
  LevelRef,
  TypeHead,
} from "@/types/codex";
import { OriginBadge, SourceBadges } from "./CodexBits";
import { critText, signed, useAbilityMods, useCodexValueLabel, usePrice } from "./typeDisplay";

const cardClass =
  "group block rounded-[var(--radius-card)] border border-line bg-paper px-4 py-3 transition-colors hover:border-moss-400 hover:bg-vellum";

function Title({
  name,
  alternateName,
  official,
  contentLocale,
}: {
  name: string;
  alternateName: string | null;
  official: boolean;
  contentLocale: AppLocale;
}) {
  const t = useTranslations("codex");
  const ui = useLocale();
  // Contenido que no existe en el idioma de la interfaz (el de PF1 sin traducción va solo en inglés).
  const foreign = contentLocale !== ui;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 lang={foreign ? contentLocale : undefined} className="font-display text-lg font-bold leading-tight group-hover:text-moss-700">
          {name}
        </h3>
        {alternateName && alternateName !== name ? <p className="text-sm italic text-ink-faint">{alternateName}</p> : null}
      </div>
      <div className="flex shrink-0 gap-1.5">
        {foreign ? (
          <Badge>
            <span aria-hidden>{contentLocale.toUpperCase()}</span>
            <span className="sr-only">{t(`onlyInLocale.${contentLocale}`)}</span>
          </Badge>
        ) : null}
        {official ? null : <OriginBadge official={false} />}
      </div>
    </div>
  );
}

/** Niveles por clase (y por dominio o linaje, si no hay clases) en una línea: "Mago 3, Hechicero 3…". */
function levelsLine(levels: LevelRef[], max = 4): string {
  const classes = levels.filter((l) => l.kind === "CLASS");
  const list = classes.length ? classes : levels;
  const text = list.slice(0, max).map((l) => `${l.name} ${l.level}`).join(", ");
  return list.length > max ? `${text}…` : text;
}

export function SpellResultCard({ spell, href }: { spell: CodexSpell; href: string }) {
  const school = [spell.school?.name, spell.subschool && `(${spell.subschool.name})`].filter(Boolean).join(" ");
  const descriptors = spell.descriptors.map((d) => d.name).join(", ");
  return (
    <Link href={href} className={cardClass}>
      <Title name={spell.name} alternateName={spell.alternateName} official={spell.official} contentLocale={spell.contentLocale} />
      <p className="mt-1 text-sm text-ink-soft">
        {school}
        {descriptors ? <span className="text-ink-faint"> [{descriptors}]</span> : null}
        {spell.levels.length ? <span> · {levelsLine(spell.levels)}</span> : null}
      </p>
      {spell.summary ? <p className="mt-1 line-clamp-2 text-sm text-ink">{spell.summary}</p> : null}
      <div className="mt-2"><SourceBadges sources={spell.sources} /></div>
    </Link>
  );
}

export function FeatResultCard({ feat, href }: { feat: CodexFeat; href: string }) {
  const featType = useFeatTypeLabel();
  return (
    <Link href={href} className={cardClass}>
      <Title name={feat.name} alternateName={feat.alternateName} official={feat.official} contentLocale={feat.contentLocale} />
      {feat.tipos.length ? <p className="mt-1 text-sm text-ink-soft">{feat.tipos.map(featType).join(", ")}</p> : null}
      {feat.prerequisitesText ? <p className="mt-1 line-clamp-2 text-sm text-ink">{feat.prerequisitesText}</p> : null}
      <div className="mt-2"><SourceBadges sources={feat.sources} /></div>
    </Link>
  );
}

export function RuleResultCard({ rule, href }: { rule: CodexRule; href: string }) {
  const t = useTranslations("codex.stats");
  const locale = useLocale();
  const stat =
    rule.abilityBonus != null
      ? `+${rule.abilityBonus}`
      : rule.abilityPriceGp != null
        ? t("priceGp", { price: rule.abilityPriceGp.toLocaleString(locale) })
        : null;
  return (
    <Link href={href} className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <Title name={rule.name} alternateName={rule.alternateName} official={rule.official} contentLocale={rule.contentLocale} />
        {stat ? (
          <span className="shrink-0 rounded bg-moss-50 px-2 py-0.5 font-semibold text-moss-800" title={rule.abilityBonus != null ? t("bonus") : t("price")}>
            {stat}
          </span>
        ) : null}
      </div>
      {rule.category ? <p className="mt-1 text-sm text-ink-soft">{rule.category.name}</p> : null}
      <div className="mt-2"><SourceBadges sources={rule.sources} /></div>
    </Link>
  );
}

// =========================================================================== PF1 completo (V71)

/** Tarjeta común: título, una línea de datos, un dato destacado a la derecha y las fuentes. */
function TypeCard({ head, href, line, stat, statTitle }: { head: TypeHead; href: string; line?: string | null; stat?: string | null; statTitle?: string }) {
  return (
    <Link href={href} className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Title name={head.name} alternateName={head.alternateName} official contentLocale={head.contentLocale} />
        </div>
        {stat ? (
          <span className="shrink-0 rounded bg-moss-50 px-2 py-0.5 font-semibold text-moss-800" title={statTitle}>
            {stat}
          </span>
        ) : null}
      </div>
      {line ? <p className="mt-1 text-sm text-ink-soft">{line}</p> : null}
      <div className="mt-2"><SourceBadges sources={head.sources} /></div>
    </Link>
  );
}

const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ");

export function ItemResultCard({ item, href }: { item: CodexItem; href: string }) {
  const t = useTranslations("codex.stats");
  const v = useCodexValueLabel();
  const price = usePrice();
  const weapon = item.damageMedium ? join(item.damageMedium, critText(item), item.damageTypes.map((d) => d.name).join("/")) : null;
  const armor = item.armorBonus != null ? t("armorBonusShort", { bonus: item.armorBonus }) : null;
  return (
    <TypeCard
      head={item.head}
      href={href}
      line={join(v("category", item.category), item.subtype?.name, weapon, armor, item.slot?.name)}
      stat={price(item.priceCp)}
      statTitle={t("price")}
    />
  );
}

export function ClassResultCard({ cls, href }: { cls: CodexClass; href: string }) {
  const t = useTranslations("codex.stats");
  const v = useCodexValueLabel();
  return (
    <TypeCard
      head={cls.head}
      href={href}
      line={join(
        cls.classType ? v("classType", cls.classType) : null,
        cls.bab ? t("babShort", { bab: v("bab", cls.bab) }) : null,
        cls.spellTradition ? v("tradition", cls.spellTradition) : null
      )}
      stat={cls.hitDie ? `d${cls.hitDie}` : null}
      statTitle={t("hitDie")}
    />
  );
}

export function RaceResultCard({ race, href }: { race: CodexRace; href: string }) {
  const mods = useAbilityMods();
  return <TypeCard head={race.head} href={href} line={join(race.size?.name, race.creatureType?.name, mods(race.abilityMods))} />;
}

export function AbilityResultCard({ ability, href }: { ability: CodexAbility; href: string }) {
  const v = useCodexValueLabel();
  const classes = ability.classes.map((c) => c.name).filter(Boolean);
  return (
    <TypeCard
      head={ability.head}
      href={href}
      line={join(v("kind", ability.kind), classes.slice(0, 3).join(", ") + (classes.length > 3 ? "…" : ""))}
      stat={ability.abilityType ? v("abilityType", ability.abilityType) : null}
    />
  );
}

export function TemplateResultCard({ template, href }: { template: CodexTemplate; href: string }) {
  const t = useTranslations("codex.stats");
  const flags = [template.simple && t("simple"), template.acquired && t("acquired"), template.inherited && t("inherited")];
  return (
    <TypeCard
      head={template.head}
      href={href}
      line={join(...flags)}
      stat={template.crOffset != null ? t("crShort", { cr: signed(template.crOffset)! }) : null}
      statTitle={t("cr")}
    />
  );
}

export function TableResultCard({ table, href }: { table: CodexTable; href: string }) {
  const t = useTranslations("codex.stats");
  const v = useCodexValueLabel();
  return (
    <TypeCard
      head={table.head}
      href={href}
      line={join(v("group", table.group), t("results", { count: table.resultCount }))}
      stat={table.formula}
      statTitle={t("formula")}
    />
  );
}

/** Habilidad: la característica clave como dato y lo de la tabla 4-3 en la línea. */
export function SkillResultCard({ skill, href }: { skill: CodexSkill; href: string }) {
  const t = useTranslations("codex.stats");
  const v = useCodexValueLabel();
  return (
    <TypeCard
      head={skill.head}
      href={href}
      line={join(
        v("ability", skill.ability),
        skill.trainedOnly === true && t("trainedOnly"),
        skill.trainedOnly === false && t("untrained"),
        skill.armorPenalty && t("armorPenalty"),
        skill.optional && t("optionalSkill")
      )}
      stat={t(`abilityShort.${skill.ability}`)}
      statTitle={t("keyAbility")}
    />
  );
}
