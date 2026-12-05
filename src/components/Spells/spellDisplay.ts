import type { Spell } from "@/api/spellsApi";

/** Textos que necesitan estas funciones; salen de useTranslations("spells"). */
export type SpellLabels = { none: string; yes: string; no: string; divineFocusAbbr: string };

const dash = "—";

/** Un conjuro es casero si tiene autor; los oficiales no tienen ownerUserId. */
export const isHomebrewSpell = (spell: Spell) => spell.ownerUserId != null;

export const getSpellSchoolLabel = (spell: Spell) => spell.schoolName || spell.schoolCode || "";

export const getSpellSubschoolLabel = (spell: Spell) => spell.subschoolName || "";

export const getSpellCastingTime = (spell: Spell) => spell.castingTime || dash;

export const getSpellRange = (spell: Spell) => spell.rangeText || dash;

export const getSpellDuration = (spell: Spell) => spell.durationText || dash;

export const getSpellTarget = (spell: Spell) => spell.target || dash;

export const getSpellSavingThrow = (spell: Spell, labels: SpellLabels) => spell.savingThrow || labels.none;

export const getSpellResistance = (spell: Spell, labels: SpellLabels) => {
  if (typeof spell.spellResistance === "boolean") return spell.spellResistance ? labels.yes : labels.no;
  return dash;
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
  return parts.length > 0 ? parts.join(", ") : dash;
};

/** "Clérigo 3, Mago 2" a partir de classLevels. */
export const getSpellClassLevels = (spell: Spell, classNames: Record<string, string> = {}) =>
  Object.entries(spell.classLevels ?? {})
    .sort(([, a], [, b]) => a - b)
    .map(([code, level]) => `${classNames[code] ?? code} ${level}`)
    .join(", ");
