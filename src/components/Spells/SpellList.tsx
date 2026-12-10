import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Spell } from "@/api/spellsApi";
import { Badge, Icon } from "@/components/ui";
import { getSpellSchoolLabel, getSpellSubschoolLabel, isHomebrewSpell } from "./spellDisplay";
import { ROUTES } from "@/lib/routes";

/** Lista compacta de conjuros: nombre, escuela y resumen, enlazando a la ficha. */
export function SpellList({ spells, levelOf }: { spells: Spell[]; levelOf?: (spell: Spell) => number | undefined }) {
  const t = useTranslations("spells");
  const tc = useTranslations("content");
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
      {spells.map((spell) => {
        const school = getSpellSchoolLabel(spell);
        const subschool = getSpellSubschoolLabel(spell);
        const level = levelOf?.(spell);
        return (
          <li key={spell.id}>
            <Link href={ROUTES.pf.spell(spell.id)} className="group flex items-start gap-4 px-4 py-3.5 transition-colors hover:bg-vellum sm:px-5">
              {level !== undefined ? (
                <span
                  className="tabular mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-moss-50 text-sm font-bold text-moss-800"
                  title={t("levelN", { level })}
                >
                  {level}
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span lang={spell.contentLocale} className="font-display text-lg font-bold group-hover:text-moss-700">{spell.name}</span>
                  {school ? (
                    <span className="text-sm italic text-ink-faint">
                      {school}
                      {subschool ? ` (${subschool})` : ""}
                    </span>
                  ) : null}
                  {isHomebrewSpell(spell) ? <Badge tone="brass">{tc("homebrew")}</Badge> : null}
                </span>
                {spell.summary ? <span className="mt-0.5 line-clamp-2 block text-ink-soft">{spell.summary}</span> : null}
              </span>
              <Icon name="chevronRight" className="mt-1.5 shrink-0 text-ink-faint group-hover:text-moss-700" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
