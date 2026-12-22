import type { Spell } from "@/api/spellsApi";

/** Textos que necesitan estas funciones; salen de useTranslations("spells"). */
export type SpellLabels = { yes: string; no: string; divineFocusAbbr: string };

/**
 * Los campos de la ficha devuelven null cuando no hay dato: la ficha muestra "Sin datos" en vez de "—" o
 * "Ninguna", porque en el origen un campo vacío no siempre significa "ninguno" (por ejemplo, la salvación).
 */
const orNull = (v: string | null | undefined) => (v && v.trim() ? v : null);

/** Un conjuro es casero si tiene autor; los oficiales no tienen ownerUserId. */
export const isHomebrewSpell = (spell: Spell) => spell.ownerUserId != null;

export const getSpellSchoolLabel = (spell: Spell) => spell.schoolName || spell.schoolCode || "";

export const getSpellSubschoolLabel = (spell: Spell) => spell.subschoolName || "";

export const getSpellCastingTime = (spell: Spell) => orNull(spell.castingTime);

export const getSpellRange = (spell: Spell) => orNull(spell.rangeText);

export const getSpellDuration = (spell: Spell) => orNull(spell.durationText);

export const getSpellTarget = (spell: Spell) => orNull(spell.target);

export const getSpellSavingThrow = (spell: Spell) => orNull(spell.savingThrow);

export const getSpellResistance = (spell: Spell, labels: SpellLabels) => {
  if (typeof spell.spellResistance === "boolean") return spell.spellResistance ? labels.yes : labels.no;
  return null;
};

/** Componentes con su descripción entre paréntesis, como en los manuales. */
export const getSpellComponents = (spell: Spell, labels: SpellLabels) => {
  const df = labels.divineFocusAbbr;
  const parts = [
    spell.componentsV && "V",
    spell.componentsS && "S",
    spell.componentsM && (spell.materialDesc ? `M (${spell.materialDesc})` : "M"),
    spell.componentsF && (spell.focusDesc ? `F (${spell.focusDesc})` : "F"),
    spell.componentsDf && (spell.divineFocusDesc ? `${df} (${spell.divineFocusDesc})` : df),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
};

/** "Clérigo 3, Mago 2" a partir de classLevels. */
export const getSpellClassLevels = (spell: Spell, classNames: Record<string, string> = {}) =>
  Object.entries(spell.classLevels ?? {})
    .sort(([, a], [, b]) => a - b)
    .map(([code, level]) => `${classNames[code] ?? code} ${level}`)
    .join(", ");
