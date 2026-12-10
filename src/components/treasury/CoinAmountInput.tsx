"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui";
import { cn } from "@/lib/cn";
import { amountError, coinKey, DENOMINATIONS, MAX_DECIMALS } from "@/lib/treasury/coins";
import type { CoinsInput } from "@/types/treasury";

type Props = {
  value: CoinsInput;
  onChange: (next: CoinsInput) => void;
  legend: string;
  disabled?: boolean;
  autoFocus?: boolean;
};

/**
 * Una cantidad por moneda. Admite decimales ("175,5" PO), que el backend baja a las monedas
 * menores: 175 PO y 5 PP.
 */
export function CoinAmountInput({ value, onChange, legend, disabled, autoFocus }: Props) {
  const t = useTranslations("treasury.coins");
  const te = useTranslations("treasury.amountErrors");
  const id = useId();

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-1.5 text-sm font-semibold text-ink">{legend}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DENOMINATIONS.map((d, i) => {
          const key = coinKey(d);
          const err = amountError(value[key], d);
          const inputId = `${id}-${d}`;
          const errId = `${inputId}-error`;
          return (
            <div key={d} className="flex flex-col gap-1">
              <label htmlFor={inputId} className="text-sm text-ink-soft">
                <abbr title={t(`name.${d}`)} className="font-semibold text-ink no-underline">{t(`short.${d}`)}</abbr>
                <span className="sr-only"> ({t(`name.${d}`)})</span>
              </label>
              <Input
                id={inputId}
                inputMode={MAX_DECIMALS[d] > 0 ? "decimal" : "numeric"}
                autoComplete="off"
                placeholder="0"
                value={value[key] ?? ""}
                onChange={(e) => onChange({ ...value, [key]: e.target.value })}
                invalid={err !== null}
                aria-describedby={err ? errId : undefined}
                data-autofocus={autoFocus && i === 1 ? true : undefined}
                className={cn("tabular text-right")}
              />
              {err ? (
                <p id={errId} className="text-xs text-blood">
                  {err === "format" ? te("format") : te("decimals", { max: MAX_DECIMALS[d], coin: t(`short.${d}`) })}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="mt-1.5 text-sm text-ink-faint">{t("decimalsHint")}</p>
    </fieldset>
  );
}
