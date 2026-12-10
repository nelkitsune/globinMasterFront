"use client";

import { useTranslations } from "next-intl";
import { Button, Field, Input } from "@/components/ui";

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100] as const;

/** Suma un dado a la fórmula: "" → "1d20"; "1d20+5" → "1d20+5+1d6". */
export const appendDie = (formula: string, sides: number) => {
  const f = formula.trim();
  return f ? `${f}+1d${sides}` : `1d${sides}`;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  label?: string;
  disabled?: boolean;
};

/** Fórmula con los botones de dados rápidos y la ayuda de sintaxis. */
export function FormulaField({ value, onChange, error, label, disabled }: Props) {
  const t = useTranslations("dice");
  return (
    <div className="flex flex-col gap-2">
      <Field label={label ?? t("formula")} error={error ?? undefined} hint={t("formulaHint")} required>
        {(p) => (
          <Input
            id={p.id}
            aria-describedby={p.describedBy}
            invalid={p.invalid}
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            placeholder="1d20+5"
            className="font-mono"
            disabled={disabled}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </Field>
      <div role="group" aria-label={t("quickDice")} className="flex flex-wrap gap-1.5">
        {QUICK_DICE.map((s) => (
          <Button
            key={s}
            type="button"
            size="sm"
            variant="secondary"
            disabled={disabled}
            aria-label={t("addDie", { sides: s })}
            onClick={() => onChange(appendDie(value, s))}
          >
            d{s}
          </Button>
        ))}
      </div>
    </div>
  );
}
