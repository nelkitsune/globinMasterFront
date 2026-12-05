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
} from "./spellDisplay";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[minmax(8rem,11rem)_1fr] gap-3 border-b border-line py-2 last:border-b-0">
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="text-ink-soft">{value}</dd>
    </div>
  );
}

/** Ficha de conjuro con el formato de bloque de los manuales. */
export function SpellStatBlock({ spell, classNames }: { spell: Spell; classNames?: Record<string, string> }) {
  const school = getSpellSchoolLabel(spell);
  const subschool = getSpellSubschoolLabel(spell);
  const levels = getSpellClassLevels(spell, classNames);

  return (
    <article className="rounded-[var(--radius-card)] border border-line bg-paper">
      <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold sm:text-4xl">{spell.name}</h1>
            {spell.originalName && spell.originalName !== spell.name ? (
              <p className="mt-1 italic text-ink-faint">{spell.originalName}</p>
            ) : null}
          </div>
          <Badge tone={isHomebrewSpell(spell) ? "brass" : "moss"}>{isHomebrewSpell(spell) ? "Casero" : "Oficial"}</Badge>
        </div>
        {school ? (
          <p className="mt-3 text-lg italic text-ink-soft">
            {school}
            {subschool ? ` (${subschool})` : ""}
          </p>
        ) : null}
      </header>

      <div className="px-5 py-4 sm:px-8">
        <dl>
          {levels ? <Row label="Nivel" value={levels} /> : null}
          <Row label="Tiempo de lanzamiento" value={getSpellCastingTime(spell)} />
          <Row label="Componentes" value={getSpellComponents(spell)} />
          <Row label="Alcance" value={getSpellRange(spell)} />
          {spell.areaText ? <Row label="Área" value={spell.areaText} /> : null}
          <Row label="Objetivo" value={getSpellTarget(spell)} />
          <Row label="Duración" value={getSpellDuration(spell)} />
          <Row label="Tiro de salvación" value={getSpellSavingThrow(spell)} />
          <Row label="Resistencia a conjuros" value={getSpellResistance(spell)} />
        </dl>
      </div>

      <div className="border-t border-line px-5 py-6 sm:px-8">
        <h2 className="sr-only">Descripción</h2>
        <p className="prose-rules text-[1.05rem] text-ink">{spell.description || spell.descripcion || "Este conjuro no tiene descripción cargada."}</p>
        {spell.source ? <p className="mt-6 text-sm text-ink-faint">Fuente: {spell.source}</p> : null}
      </div>
    </article>
  );
}
