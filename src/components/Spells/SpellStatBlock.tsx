import { useTranslations } from "next-intl";
import type { Spell } from "@/api/spellsApi";
import { Badge } from "@/components/ui";
import {
  getSpellCastingTime,
  getSpellClassLevels,
  getSpellComponents,
  getSpellDuration,
  getSpellRange,
  getSpellResistance,
  getSpellSavingThrow,
  getSpellSchoolLabel,
  getSpellSubschoolLabel,
  getSpellTarget,
  isHomebrewSpell,
  type SpellLabels,
} from "./spellDisplay";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[minmax(8rem,11rem)_1fr] gap-3 border-b border-line py-2 last:border-b-0">
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="text-ink-soft">{value}</dd>
    </div>
  );
}

/**
 * Ficha de conjuro con el formato de bloque de los manuales.
 * `toolbar` va debajo del encabezado (por ejemplo, el botón para cambiar de idioma).
 */
export function SpellStatBlock({
  spell,
  classNames,
  toolbar,
}: {
  spell: Spell;
  classNames?: Record<string, string>;
  toolbar?: React.ReactNode;
}) {
  const t = useTranslations("spells");
  const tc = useTranslations("content");
  const labels: SpellLabels = { none: t("none"), yes: t("yes"), no: t("no"), divineFocusAbbr: t("divineFocusAbbr") };
  const school = getSpellSchoolLabel(spell);
  const subschool = getSpellSubschoolLabel(spell);
  const levels = getSpellClassLevels(spell, classNames);

  return (
    <article lang={spell.contentLocale} className="rounded-[var(--radius-card)] border border-line bg-paper">
      <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold sm:text-4xl">{spell.name}</h1>
            {spell.alternateName && spell.alternateName !== spell.name ? (
              <p className="mt-1 italic text-ink-faint">{spell.alternateName}</p>
            ) : null}
          </div>
          <Badge tone={isHomebrewSpell(spell) ? "brass" : "moss"}>{isHomebrewSpell(spell) ? tc("homebrew") : tc("official")}</Badge>
        </div>
        {school ? (
          <p className="mt-3 text-lg italic text-ink-soft">
            {school}
            {subschool ? ` (${subschool})` : ""}
          </p>
        ) : null}
        {toolbar ? <div className="mt-4">{toolbar}</div> : null}
      </header>

      <div className="px-5 py-4 sm:px-8">
        <dl>
          {levels ? <Row label={t("level")} value={levels} /> : null}
          <Row label={t("castingTime")} value={getSpellCastingTime(spell)} />
          <Row label={t("components")} value={getSpellComponents(spell, labels)} />
          <Row label={t("range")} value={getSpellRange(spell)} />
          {spell.areaText ? <Row label={t("area")} value={spell.areaText} /> : null}
          <Row label={t("target")} value={getSpellTarget(spell)} />
          <Row label={t("duration")} value={getSpellDuration(spell)} />
          <Row label={t("savingThrow")} value={getSpellSavingThrow(spell, labels)} />
          <Row label={t("spellResistance")} value={getSpellResistance(spell, labels)} />
        </dl>
      </div>

      <div className="border-t border-line px-5 py-6 sm:px-8">
        <h2 className="sr-only">{t("description")}</h2>
        <p className="prose-rules text-[1.05rem] text-ink">{spell.description || t("noDescription")}</p>
        {spell.source ? <p className="mt-6 text-sm text-ink-faint">{tc("source", { source: spell.source })}</p> : null}
      </div>
    </article>
  );
}
