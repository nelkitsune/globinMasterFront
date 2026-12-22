"use client";

import { ConstructionView } from "@/components/crafting/campaign/ConstructionView";
import Link from "next/link";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/config";
import { getCodexType } from "@/api/codexApi";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, Badge, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import type { CodexTypeKind } from "@/lib/codex/editions";
import { ROUTES } from "@/lib/routes";
import type {
  AbilityExtra,
  ClassExtra,
  CodexAbility,
  CodexClass,
  CodexItem,
  CodexRace,
  CodexSkill,
  CodexTable,
  CodexTemplate,
  CodexTypeDetail,
  ItemExtra,
  ItemPoison,
  Link as ItemLink,
  NamedCode,
  RaceExtra,
  SkillExtra,
  TableExtra,
  TemplateExtra,
} from "@/types/codex";
import { BookBlocks } from "./BookBlocks";
import { textWithTables } from "@/lib/codex/featText";
import { ClassOptions, ClassTraits, FamiliarTables, LoremasterSecrets } from "./ClassDetails";
import { ClassTable } from "./ClassTable";
import { EditionBadge, SourceList } from "./CodexBits";
import { critText, signed, useAbilityMods, useCodexValueLabel, usePrice } from "./typeDisplay";

type Stat = { label: string; value: React.ReactNode } | null | undefined | false | "" | 0;

/** Datos destacados al principio de la ficha (como los de las aptitudes de armas). */
function StatGrid({ stats }: { stats: Stat[] }) {
  const shown = stats.filter(Boolean) as { label: string; value: React.ReactNode }[];
  if (!shown.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-line px-5 py-4 sm:grid-cols-3 sm:px-8">
      {shown.map((s) => (
        <div key={s.label}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{s.label}</dt>
          <dd className="text-ink">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-t border-line px-5 py-5 sm:px-8">
      <h2 id={id} className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const names = (list: NamedCode[]) => list.map((x) => x.name).join(", ");

function Links({ links, href }: { links: ItemLink[]; href: (id: number) => string }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {links.map((l) => (
        <li key={l.id}>
          <Link href={href(l.id)} className="text-moss-700 underline-offset-2 hover:underline">{l.name ?? `#${l.id}`}</Link>
        </li>
      ))}
    </ul>
  );
}

/** Habilidades de clase, cada una enlazada a su ficha (una especialidad, a su habilidad). */
/** Van dentro de un párrafo: el subrayado es fijo, para no distinguirlos solo por el color (axe `link-in-text-block`). */
function SkillNames({ list, ids, slug }: { list: NamedCode[]; ids: Record<string, number> | undefined; slug: string }) {
  return (
    <>
      {list.map((s, i) => {
        const id = ids?.[s.code];
        return (
          <span key={s.code}>
            {i > 0 ? ", " : null}
            {id ? (
              <Link href={ROUTES.codex.item(slug, "skills", id)} className="text-moss-700 underline underline-offset-2 hover:text-moss-800">
                {s.name}
              </Link>
            ) : (
              s.name
            )}
          </span>
        );
      })}
    </>
  );
}

// =========================================================================== por tipo

function ClassBody({ cls, extra, slug }: { cls: CodexClass; extra: ClassExtra; slug: string }) {
  const t = useTranslations("codex.type");
  const v = useCodexValueLabel();
  const abilityHref = (id: number) => ROUTES.codex.item(slug, "abilities", id);
  return (
    <>
      <StatGrid
        stats={[
          cls.classType ? { label: t("classType"), value: v("classType", cls.classType) } : null,
          extra.alignment ? { label: t("alignmentLabel"), value: t(`alignment.${extra.alignment}`) } : null,
          cls.hitDie ? { label: t("hitDie"), value: `d${cls.hitDie}` } : null,
          cls.skillRanks != null && { label: t("skillRanks"), value: t("perLevel", { n: cls.skillRanks }) },
          cls.bab && { label: t("bab"), value: v("bab", cls.bab) },
          cls.fort && { label: t("saves"), value: `${t("fort")} ${v("save", cls.fort)} · ${t("ref")} ${v("save", cls.ref ?? "")} · ${t("will")} ${v("save", cls.will ?? "")}` },
          cls.castingType && {
            label: t("casting"),
            value: [v("tradition", cls.spellTradition ?? ""), v("castingType", cls.castingType), cls.castingAbility && t(`ability.${cls.castingAbility}`)]
              .filter(Boolean)
              .join(" · "),
          },
          cls.wealth && { label: t("wealth"), value: t("wealthGp", { formula: cls.wealth }) },
        ]}
      />
      {extra.requirements ? (
        <Section title={t("requirements")}>
          {extra.requirements.split("\n").map((p) => (
            <p key={p} className="mb-2 text-sm last:mb-0">{p}</p>
          ))}
        </Section>
      ) : null}
      <Section title={t("progression")}>
        <ClassTable cls={cls} extra={extra} abilityHref={abilityHref} />
      </Section>
      {extra.spellClass ? (
        <Section title={t("spellList")}>
          <ButtonLink href={`${ROUTES.codex.list(slug, "spells")}?clase=${extra.spellClass}`} variant="secondary" size="sm">
            {t("spellListLink", { name: cls.head.name })}
          </ButtonLink>
        </Section>
      ) : null}
      {extra.skills.length || extra.skillChoice ? (
        <Section title={t("classSkills")}>
          {extra.skills.length ? (
            <p className="text-sm"><SkillNames list={extra.skills} ids={extra.skillIds} slug={slug} /></p>
          ) : null}
          {extra.skillChoice ? (
            <p className="text-sm">
              {t("skillChoiceText", { count: extra.skillChoice })}{" "}
              <Link href={ROUTES.codex.list(slug, "skills")} className="text-moss-700 underline underline-offset-2 hover:text-moss-800">
                {t("skillChoiceLink")}
              </Link>
            </p>
          ) : null}
          {extra.backgroundSkills.length ? (
            <p className="mt-2 text-sm text-ink-soft">
              {t("backgroundSkillsLabel")} <SkillNames list={extra.backgroundSkills} ids={extra.skillIds} slug={slug} />
            </p>
          ) : null}
        </Section>
      ) : null}
      {extra.bonusLanguages.length ? (
        <Section title={t("bonusLanguages")}>
          <p className="text-sm">{t("bonusLanguagesText", { languages: names(extra.bonusLanguages) })}</p>
        </Section>
      ) : null}
      {extra.armorProficiencies.length || extra.weaponProficiencies.length ? (
        <Section title={t("proficiencies")}>
          {extra.weaponProficiencies.length ? (
            <p className="text-sm"><span className="font-semibold">{t("weapons")}:</span> {names(extra.weaponProficiencies)}</p>
          ) : null}
          {extra.armorProficiencies.length ? (
            <p className="mt-1 text-sm"><span className="font-semibold">{t("armor")}:</span> {names(extra.armorProficiencies)}</p>
          ) : null}
        </Section>
      ) : null}
      {extra.traits.length ? (
        <Section title={t("traits")}>
          <ClassTraits traits={extra.traits} abilityHref={abilityHref} />
        </Section>
      ) : null}
      {extra.bookTables.FAMILIARS ? (
        <Section title={t("familiars.title")}>
          <FamiliarTables tables={extra.bookTables} />
        </Section>
      ) : null}
      {extra.bookTables.LOREMASTER_SECRETS ? (
        <Section title={t("secrets.title")}>
          <LoremasterSecrets tables={extra.bookTables} />
        </Section>
      ) : null}
      {extra.options.length ? (
        <Section title={t("options")}>
          <p className="mb-4 text-sm text-ink-soft">{t("optionsIntro")}</p>
          <ClassOptions groups={extra.options} abilityHref={abilityHref} />
        </Section>
      ) : null}
    </>
  );
}

/** Datos de un objeto (precio, peso, daño, crítico, armadura…). La usa también la ficha de un objeto casero. */
export function ItemBody({ item, extra, slug }: { item: CodexItem; extra: ItemExtra; slug: string }) {
  const t = useTranslations("codex.type");
  const v = useCodexValueLabel();
  const price = usePrice();
  const feet = (n: number) => t("feet", { n });
  return (
    <>
      <StatGrid
        stats={[
          { label: t("category"), value: [v("category", item.category), item.subtype?.name].filter(Boolean).join(" · ") },
          item.priceCp != null && { label: t("price"), value: price(item.priceCp) },
          item.weight != null && Number(item.weight) > 0 && { label: t("weight"), value: t("pounds", { n: Number(item.weight) }) },
          item.handling && { label: t("handling"), value: item.handling.name },
          (item.damageSmall || item.damageMedium) && {
            label: t("damage"),
            value: t("damageSizes", { small: item.damageSmall ?? "—", medium: item.damageMedium ?? "—" }),
          },
          critText(item) && { label: t("critical"), value: critText(item) },
          item.rangeFt != null && item.rangeFt > 0 && { label: t("range"), value: feet(item.rangeFt) },
          item.damageTypes.length > 0 && { label: t("damageType"), value: names(item.damageTypes) },
          item.weaponGroups.length > 0 && { label: t("weaponGroups"), value: names(item.weaponGroups) },
          item.properties.length > 0 && { label: t("properties"), value: names(item.properties) },
          item.armorType && { label: t("armorType"), value: item.armorType.name },
          item.armorBonus != null && { label: t("armorBonus"), value: `+${item.armorBonus}` },
          item.maxDex != null && { label: t("maxDex"), value: `+${item.maxDex}` },
          item.armorCheckPenalty != null && { label: t("armorCheckPenalty"), value: item.armorCheckPenalty ? `−${item.armorCheckPenalty}` : "0" },
          item.spellFailure != null && { label: t("spellFailure"), value: `${item.spellFailure} %` },
          item.slot && { label: t("slot"), value: item.slot.name },
          item.casterLevel != null && { label: t("casterLevel"), value: item.casterLevel },
          item.auraSchool && { label: t("aura"), value: v("aura", item.auraSchool) },
          item.charges != null && { label: t("charges"), value: item.charges },
        ]}
      />
      {extra.poison ? <PoisonSection poison={extra.poison} /> : null}
      {extra.cursed ? (
        <Section title={t("cursed.title")}>
          <p className="text-sm">{t("cursed.text")}</p>
          {extra.cursedOrigins?.length ? (
            <>
              <p className="mt-3 text-sm font-semibold">{t("cursed.origins")}</p>
              <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-sm">
                {extra.cursedOrigins.map((o, i) => (
                  <li key={i}>
                    {o.item ? (
                      <Link href={ROUTES.codex.item(slug, "items", o.item.id)} className="text-moss-700 underline hover:text-moss-800">
                        {o.label ?? (o.enhancement ? `${o.item.name} +${o.enhancement}` : o.item.name)}
                      </Link>
                    ) : (
                      o.label ?? (o.magicType ? t(`cursed.types.${o.magicType}`) : "")
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </Section>
      ) : null}
      {extra.construction ? <ConstructionView construction={extra.construction} headingLevel={2} /> : null}
      {extra.cursedVariants?.length ? (
        <Section title={t("cursed.variants")}>
          <Links links={extra.cursedVariants} href={(id) => ROUTES.codex.item(slug, "items", id)} />
        </Section>
      ) : null}
      {extra.tables.length ? (
        <Section title={t("inTables")}>
          <Links links={extra.tables} href={(id) => ROUTES.codex.item(slug, "tables", id)} />
        </Section>
      ) : null}
    </>
  );
}

/** Bloque de un veneno de la Tabla 16-2 (V82): tipo, CD y, en español, los textos del libro. */
function PoisonSection({ poison }: { poison: ItemPoison }) {
  const t = useTranslations("codex.type.poison");
  const rows: [string, string | number | null][] = [
    [t("delivery"), t(`deliveries.${poison.delivery}`)],
    [t("fortDc"), poison.fortDc ?? t("noDc")],
    [t("onset"), poison.onset],
    [t("frequency"), poison.frequency],
    [t("effect"), poison.effect],
    [t("initialEffect"), poison.initialEffect],
    [t("secondaryEffect"), poison.secondaryEffect],
    [t("cure"), poison.cure],
  ];
  return (
    <Section title={t("title")}>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rows.filter(([, value]) => value !== null && value !== "").map(([label, value]) => (
          <div key={label}>
            <dt className="text-ink-faint">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function RaceBody({ race, extra }: { race: CodexRace; extra: RaceExtra }) {
  const t = useTranslations("codex.type");
  const v = useCodexValueLabel();
  const mods = useAbilityMods();
  const speeds = Object.entries(race.speeds)
    .map(([k, n]) => (k === "land" ? t("feet", { n }) : `${t(`speed.${k}`)} ${t("feet", { n })}`))
    .join(", ");
  return (
    <>
      <StatGrid
        stats={[
          race.group && { label: t("raceGroup"), value: v("group", race.group) },
          race.size && { label: t("size"), value: race.size.name },
          race.creatureType && {
            label: t("creatureType"),
            value: [race.creatureType.name, extra.subtypes.length ? `(${names(extra.subtypes)})` : null].filter(Boolean).join(" "),
          },
          speeds && { label: t("speedLabel"), value: speeds },
          { label: t("abilityMods"), value: mods(race.abilityMods) || t("noMods") },
        ]}
      />
      {extra.languages.length ? (
        <Section title={t("languages")}>
          <p className="text-sm">{names(extra.languages)}</p>
        </Section>
      ) : null}
    </>
  );
}

function AbilityBody({ ability, extra, slug }: { ability: CodexAbility; extra: AbilityExtra; slug: string }) {
  const t = useTranslations("codex.type");
  const v = useCodexValueLabel();
  // Las clases que la ganan por nivel van con el nivel; las que solo la nombran, sin él.
  const withLevel = new Set(extra.gainedBy.map((g) => g.id));
  const otherClasses = ability.classes.filter((c) => !withLevel.has(c.id));
  return (
    <>
      <StatGrid
        stats={[
          { label: t("abilityKind"), value: v("kind", ability.kind) },
          ability.abilityType && { label: t("abilityType"), value: v("abilityType", ability.abilityType) },
          ability.tags.length > 0 && { label: t("tags"), value: names(ability.tags) },
        ]}
      />
      {extra.gainedBy.length || otherClasses.length ? (
        <Section title={t("classes")}>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {extra.gainedBy.map((g) => (
              <li key={`${g.id}-${g.level}`}>
                <Link href={ROUTES.codex.item(slug, "classes", g.id)} className="text-moss-700 underline-offset-2 hover:underline">
                  {g.name}
                </Link>{" "}
                <span className="text-ink-faint">{t("atLevel", { level: g.level })}</span>
              </li>
            ))}
            {otherClasses.map((c) => (
              <li key={c.id}>
                <Link href={ROUTES.codex.item(slug, "classes", c.id)} className="text-moss-700 underline-offset-2 hover:underline">{c.name}</Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {extra.templates.length ? (
        <Section title={t("templates")}>
          <Links links={extra.templates} href={(id) => ROUTES.codex.item(slug, "templates", id)} />
        </Section>
      ) : null}
    </>
  );
}

function SkillBody({ skill, extra }: { skill: CodexSkill; extra: SkillExtra }) {
  const t = useTranslations("codex.type");
  const v = useCodexValueLabel();
  const yesNo = (b: boolean | null) => (b == null ? null : b ? t("yes") : t("no"));
  return (
    <>
      <StatGrid
        stats={[
          { label: t("keyAbility"), value: v("ability", skill.ability) },
          skill.trainedOnly != null && { label: t("trainedOnly"), value: yesNo(skill.trainedOnly) },
          skill.armorPenalty != null && { label: t("armorPenalty"), value: yesNo(skill.armorPenalty) },
        ]}
      />
      {skill.optional ? <p className="border-b border-line px-5 py-3 text-sm text-ink-soft sm:px-8">{t("optionalSkill")}</p> : null}
      {/* El texto del libro ya enumera las especialidades de Saber: la lista va solo con el texto de Foundry. */}
      {extra.specialties.length && !extra.blocks ? (
        <Section title={t("specialties")}>
          <p className="text-sm">{names(extra.specialties)}</p>
        </Section>
      ) : null}
    </>
  );
}

/** Clases que tienen la habilidad como habilidad de clase: va después del texto, que es lo principal. */
function SkillClasses({ extra, slug }: { extra: SkillExtra; slug: string }) {
  const t = useTranslations("codex.type");
  if (!extra.classes.length) return null;
  return (
    <Section title={t("classSkillOf")}>
      <Links links={extra.classes} href={(id) => ROUTES.codex.item(slug, "classes", id)} />
    </Section>
  );
}

function TemplateBody({ template, extra, slug }: { template: CodexTemplate; extra: TemplateExtra; slug: string }) {
  const t = useTranslations("codex.type");
  const ts = useTranslations("codex.stats");
  const flags = [template.simple && ts("simple"), template.acquired && ts("acquired"), template.inherited && ts("inherited")].filter(Boolean);
  return (
    <>
      <StatGrid
        stats={[
          template.crOffset != null && { label: t("cr"), value: signed(template.crOffset) },
          flags.length > 0 && { label: t("templateKind"), value: flags.join(", ") },
        ]}
      />
      {extra.abilities.length ? (
        <Section title={t("abilities")}>
          <Links links={extra.abilities} href={(id) => ROUTES.codex.item(slug, "abilities", id)} />
        </Section>
      ) : null}
    </>
  );
}

function TableBody({ table, extra, slug }: { table: CodexTable; extra: TableExtra; slug: string }) {
  const t = useTranslations("codex.type");
  const v = useCodexValueLabel();
  return (
    <>
      <StatGrid
        stats={[
          { label: t("tableGroup"), value: v("group", table.group) },
          { label: t("formula"), value: <span className="font-mono">{table.formula}</span> },
        ]}
      />
      <Section title={t("results")}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-ink-faint">
              <tr>
                <th scope="col" className="w-24 py-1 pr-3">{table.formula}</th>
                <th scope="col" className="py-1">{t("result")}</th>
              </tr>
            </thead>
            <tbody>
              {extra.results.map((r, i) => (
                <tr key={i} className="border-t border-line align-top">
                  <td className="py-1.5 pr-3 tabular-nums">{r.min === r.max ? r.min : `${r.min}–${r.max}`}</td>
                  <td className="py-1.5">
                    {r.table ? (
                      <Link href={ROUTES.codex.item(slug, "tables", r.table.id)} className="text-moss-700 underline-offset-2 hover:underline">
                        {r.text}
                      </Link>
                    ) : r.item ? (
                      <Link href={ROUTES.codex.item(slug, "items", r.item.id)} className="text-moss-700 underline-offset-2 hover:underline">
                        {r.text}
                      </Link>
                    ) : (
                      r.text
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      {extra.usedBy.length ? (
        <Section title={t("usedBy")}>
          <Links links={extra.usedBy} href={(id) => ROUTES.codex.item(slug, "tables", id)} />
        </Section>
      ) : null}
    </>
  );
}

// =========================================================================== ficha

/**
 * Ficha de un objeto, clase, raza, aptitud, plantilla o tabla de PF1. La página de servidor la entrega
 * cargada; el botón ES/EN la vuelve a pedir en el otro idioma (deshabilitado si no hay traducción).
 */
export function TypeView<K extends CodexTypeKind>({
  kind,
  id,
  slug,
  initial,
}: {
  kind: K;
  id: number;
  slug: string;
  initial?: CodexTypeDetail<K>;
}) {
  const validId = Number.isInteger(id) && id > 0;
  const t = useTranslations("codex");
  const tt = useTranslations("codex.type");
  const listHref = ROUTES.codex.list(slug, kind);
  const kindLabel = t(`kinds.${kind as CodexTypeKind}`);
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const detail = useAsync(() => getCodexType(kind, id, lang), [kind, id, lang], { enabled: validId, initialData: initial });

  if (!validId || detail.status === 404) {
    return (
      <EmptyState
        icon="book"
        title={tt("notFoundTitle")}
        description={tt("notFoundDescription")}
        action={<ButtonLink href={listHref}>{tt("viewAll", { kind: kindLabel })}</ButtonLink>}
        className="my-12"
      />
    );
  }

  const d = detail.data as CodexTypeDetail<CodexTypeKind> | undefined;
  const head = d?.item.head;
  // Habilidades del libro básico: el texto de Devir llega en bloques (tablas incluidas). Objetos: la
  // descripción, con las tablas del libro intercaladas (las bardas).
  const blocks =
    kind === "skills"
      ? ((d?.extra as SkillExtra | undefined)?.blocks ?? null)
      : kind === "items"
        ? textWithTables(d?.description, (d?.extra as ItemExtra | undefined)?.bookTables)
        : null;
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={listHref} label={kindLabel} />
      {detail.loading && !d ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-48" />
        </div>
      ) : detail.error && !d ? (
        <ErrorState message={detail.error} onRetry={detail.reload} />
      ) : d && head ? (
        <article lang={head.contentLocale} className="rounded-[var(--radius-card)] border border-line bg-paper">
          <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold sm:text-4xl">{head.name}</h1>
                {head.alternateName && head.alternateName !== head.name ? (
                  <p className="mt-1 italic text-ink-faint">{head.alternateName}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <EditionBadge edition={head.edition} />
                <Badge tone="moss">{t("official")}</Badge>
              </div>
            </div>
            {kind === "items" && head.edition === "PF1E" ? (
              // Punto de partida para un objeto casero: abre el formulario con una copia (pide sesión).
              <ButtonLink href={ROUTES.library.duplicateItem(head.id)} variant="secondary" size="sm" icon="copy" className="mt-3">
                {tt("duplicateItem")}
              </ButtonLink>
            ) : null}
            <ContentLanguageToggle item={head} onChange={setLang} disabled={detail.loading} className="mt-4" />
          </header>
          {kind === "items" ? (
            <ItemBody item={d.item as CodexItem} extra={d.extra as ItemExtra} slug={slug} />
          ) : kind === "classes" ? (
            <ClassBody cls={d.item as CodexClass} extra={d.extra as ClassExtra} slug={slug} />
          ) : kind === "races" ? (
            <RaceBody race={d.item as CodexRace} extra={d.extra as RaceExtra} />
          ) : kind === "abilities" ? (
            <AbilityBody ability={d.item as CodexAbility} extra={d.extra as AbilityExtra} slug={slug} />
          ) : kind === "templates" ? (
            <TemplateBody template={d.item as CodexTemplate} extra={d.extra as TemplateExtra} slug={slug} />
          ) : kind === "skills" ? (
            <SkillBody skill={d.item as CodexSkill} extra={d.extra as SkillExtra} />
          ) : (
            <TableBody table={d.item as CodexTable} extra={d.extra as TableExtra} slug={slug} />
          )}
          {blocks ? (
            <section aria-label={tt("bookText")} className="border-t border-line px-5 py-6 sm:px-8">
              <BookBlocks blocks={blocks} />
              {d.sourceText ? <p className="mt-4 text-xs text-ink-faint">{tt("bookSource", { source: d.sourceText })}</p> : null}
            </section>
          ) : d.description ? (
            <div className="border-t border-line px-5 py-6 sm:px-8">
              <p className="prose-rules text-[1.05rem]">{d.description}</p>
            </div>
          ) : null}
          {kind === "skills" ? <SkillClasses extra={d.extra as SkillExtra} slug={slug} /> : null}
          <SourceList sources={head.sources} edition={head.edition} />
        </article>
      ) : null}
    </div>
  );
}
