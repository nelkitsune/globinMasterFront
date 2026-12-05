import type { Spell } from "@/api/spellsApi";

const dash = "—";

/** Un conjuro es casero si tiene autor; los oficiales no tienen ownerUserId. */
export const isHomebrewSpell = (spell: Spell) => spell.ownerUserId != null;

export const getSpellSchoolLabel = (spell: Spell) => spell.schoolName || spell.schoolCode || spell.escuela || "";

export const getSpellSubschoolLabel = (spell: Spell) => spell.subschoolName || "";

export const getSpellCastingTime = (spell: Spell) => spell.castingTime || spell.tiempoIncantacion || dash;

export const getSpellRange = (spell: Spell) => spell.rangeText || spell.rango || dash;

export const getSpellDuration = (spell: Spell) => spell.durationText || spell.duracion || dash;

export const getSpellTarget = (spell: Spell) => spell.target || spell.objetivo || dash;

export const getSpellSavingThrow = (spell: Spell) => spell.savingThrow || spell.salvacion || "Ninguna";

export const getSpellResistance = (spell: Spell) => {
  if (typeof spell.resistenciaConjuros === "string") return spell.resistenciaConjuros;
  if (typeof spell.spellResistance === "boolean") return spell.spellResistance ? "Sí" : "No";
  return dash;
};

/** Componentes con su descripción entre paréntesis, como en los manuales. */
export const getSpellComponents = (spell: Spell) => {
  const parts = [
    spell.componentsV && "V",
    spell.componentsS && "S",
    spell.componentsM && (spell.materialDesc ? `M (${spell.materialDesc})` : "M"),
    spell.componentsF && (spell.focusDesc ? `F (${spell.focusDesc})` : "F"),
    spell.componentsDf && (spell.divineFocusDesc ? `FD (${spell.divineFocusDesc})` : "FD"),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : dash;
};

/** "Clérigo 3, Mago 2" a partir de classLevels. */
export const getSpellClassLevels = (spell: Spell, classNames: Record<string, string> = {}) =>
  Object.entries(spell.classLevels ?? {})
    .sort(([, a], [, b]) => a - b)
    .map(([code, level]) => `${classNames[code] ?? code} ${level}`)
    .join(", ");
