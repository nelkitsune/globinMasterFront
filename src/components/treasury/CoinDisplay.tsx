"use client";

import { useLocale, useTranslations } from "next-intl";
import { INTL_TAG, type AppLocale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { formatGold, isZeroCopper, nonZeroParts, toCopper } from "@/lib/treasury/coins";
import type { Coins, Denomination } from "@/types/treasury";

/** Color de cada moneda (solo el punto decorativo; el texto siempre es tinta). */
const DOT: Record<Denomination, string> = {
  PT: "bg-[#9aa4ae]",
  PO: "bg-brass",
  PP: "bg-[#c3c3ba]",
  PC: "bg-[#b5653a]",
};

type Props = {
  coins: Coins;
  /** Variación: muestra el signo (+ o −) de cada moneda. */
  signed?: boolean;
  size?: "sm" | "md" | "lg";
  /** Qué mostrar si no hay ninguna moneda. */
  emptyLabel?: string;
  className?: string;
};

/** Monedas por denominación, tal como están guardadas: 175 PO · 5 PP. */
export function CoinDisplay({ coins, signed = false, size = "md", emptyLabel, className }: Props) {
  const t = useTranslations("treasury.coins");
  const locale = INTL_TAG[useLocale() as AppLocale];
  const number = new Intl.NumberFormat(locale);
  const parts = nonZeroParts(coins);

  if (parts.length === 0) {
    return <span className={cn("text-ink-faint", className)}>{emptyLabel ?? t("none")}</span>;
  }
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-3 gap-y-1", className)}>
      {parts.map(({ d, value }) => (
        <span key={d} className="inline-flex items-baseline gap-1 whitespace-nowrap">
          <span className={cn("inline-block shrink-0 rounded-full self-center", DOT[d], size === "lg" ? "h-3 w-3" : "h-2 w-2")} aria-hidden="true" />
          <span
            className={cn(
              "tabular font-semibold text-ink",
              size === "lg" && "font-display text-3xl font-bold",
              size === "sm" && "text-sm",
              signed && value < 0 && "text-blood",
              signed && value > 0 && "text-moss-700"
            )}
          >
            {signed ? (value > 0 ? "+" : "−") : ""}
            {number.format(Math.abs(value))}
          </span>
          <abbr title={t(`name.${d}`)} className={cn("no-underline text-ink-soft", size === "sm" ? "text-xs" : "text-sm")}>
            {t(`short.${d}`)}
          </abbr>
        </span>
      ))}
    </span>
  );
}

/** "Equivale a 175,5 PO": el valor total en oro, sin redondear. */
export function GoldEquivalent({ coins, className }: { coins: Coins; className?: string }) {
  const t = useTranslations("treasury.coins");
  const locale = INTL_TAG[useLocale() as AppLocale];
  const copper = toCopper(coins);
  if (isZeroCopper(copper)) return null;
  return <span className={cn("text-sm text-ink-faint", className)}>{t("equivalent", { amount: formatGold(copper, locale) })}</span>;
}
