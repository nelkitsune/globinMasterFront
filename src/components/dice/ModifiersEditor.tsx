"use client";

import { useTranslations } from "next-intl";
import type { RollModifier } from "@/types/dice";
import { Button, IconButton, Input } from "@/components/ui";
import { newLocalKey } from "@/lib/dice/localHistory";

export const MAX_MODIFIERS = 10;

/** Fila editable: el valor queda como texto mientras se escribe ("-", "+"). */
export type ModifierRow = { key: string; label: string; value: string };

export const newModifierRow = (): ModifierRow => ({ key: newLocalKey(), label: "", value: "" });

/** Filas con un número entero válido y distinto de cero. */
export function toModifiers(rows: ModifierRow[]): RollModifier[] {
  return rows
    .map((r) => ({ label: r.label.trim() || null, value: Number(r.value.trim().replace(/^\+/, "")) }))
    .filter((m) => Number.isInteger(m.value) && m.value !== 0);
}

/** true si alguna fila tiene un valor que no es un entero. */
export const hasInvalidModifier = (rows: ModifierRow[]) =>
  rows.some((r) => r.value.trim() !== "" && !/^[+-]?\d{1,5}$/.test(r.value.trim()));

type Props = {
  rows: ModifierRow[];
  onChange: (rows: ModifierRow[]) => void;
  /** Para los textos accesibles: "Modificadores de Guardia". */
  owner?: string;
  disabled?: boolean;
};

/**
 * Sumas y restas con nombre que se agregan a la fórmula según la situación
 * ("-5 distraído", "+4 mascota atenta").
 */
export function ModifiersEditor({ rows, onChange, owner, disabled }: Props) {
  const t = useTranslations("dice");
  const update = (key: string, patch: Partial<ModifierRow>) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="text-sm font-semibold text-ink">
        {owner ? t("modifiersOf", { name: owner }) : t("modifiers")}
      </legend>
      {rows.length === 0 ? <p className="text-sm text-ink-faint">{t("modifiersHint")}</p> : null}
      <ul className="flex flex-col gap-2">
        {rows.map((r, i) => {
          const invalid = r.value.trim() !== "" && !/^[+-]?\d{1,5}$/.test(r.value.trim());
          return (
            <li key={r.key} className="flex items-center gap-2">
              {/* El Input ocupa todo el ancho: el tamaño lo da su contenedor. */}
              <div className="w-20 shrink-0">
                <Input
                  aria-label={t("modifierValue", { n: i + 1 })}
                  inputMode="numeric"
                  placeholder="+2"
                  maxLength={6}
                  invalid={invalid}
                  value={r.value}
                  onChange={(e) => update(r.key, { value: e.target.value })}
                />
              </div>
              <div className="min-w-0 flex-1">
                <Input
                  aria-label={t("modifierLabel", { n: i + 1 })}
                  placeholder={t("modifierLabelPlaceholder")}
                  maxLength={40}
                  value={r.label}
                  onChange={(e) => update(r.key, { label: e.target.value })}
                />
              </div>
              <IconButton
                icon="x"
                size="sm"
                label={t("removeModifier", { n: i + 1 })}
                onClick={() => onChange(rows.filter((x) => x.key !== r.key))}
              />
            </li>
          );
        })}
      </ul>
      {rows.length < MAX_MODIFIERS ? (
        <Button type="button" variant="subtle" size="sm" icon="plus" className="self-start" onClick={() => onChange([...rows, newModifierRow()])}>
          {t("addModifier")}
        </Button>
      ) : null}
    </fieldset>
  );
}
