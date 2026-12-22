"use client";

import { useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { CodexItem } from "@/types/codex";

/** Formatos de los datos de PF1 completo, compartidos por las tarjetas y las fichas. */

/**
 * Nombre de un valor fijo de los tipos de PF1 completo (categoría de objeto, progresión, tamaño…):
 * `codex.v.<parámetro>.<código>`. Los dados de golpe se muestran como "d8".
 */
export function useCodexValueLabel(): (param: string, code: string) => string {
  const t = useTranslations("codex.v");
  return useCallback(
    (param: string, code: string) => (param === "hitDie" ? `d${code}` : t.has(`${param}.${code}`) ? t(`${param}.${code}`) : code),
    [t]
  );
}

const ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"] as const;

/** Precio en piezas de cobre a "1.500 po" / "5 pp" / "3 pc", con la moneda más grande que da entero. */
export function usePrice(): (cp: number | null) => string | null {
  const t = useTranslations("codex.stats");
  const locale = useLocale();
  return useCallback(
    (cp: number | null) => {
      if (cp == null) return null;
      if (cp % 100 === 0) return t("priceGp", { price: (cp / 100).toLocaleString(locale) });
      if (cp % 10 === 0) return t("priceSp", { price: (cp / 10).toLocaleString(locale) });
      return t("priceCp", { price: cp.toLocaleString(locale) });
    },
    [t, locale]
  );
}

/** "19–20/×2" o "×3" (el rango solo si no es 20). */
export function critText(item: Pick<CodexItem, "critRange" | "critMult">): string | null {
  if (item.critMult == null && item.critRange == null) return null;
  const range = item.critRange != null && item.critRange < 20 ? `${item.critRange}–20` : null;
  const mult = item.critMult != null ? `×${item.critMult}` : null;
  return [range, mult].filter(Boolean).join("/");
}

/** Modificadores de característica "+2 Con, +2 Sab, −2 Car" en el orden de las características. */
export function useAbilityMods(): (mods: Record<string, number>) => string {
  const t = useTranslations("codex.abilityShort");
  return useCallback(
    (mods: Record<string, number>) =>
      ABILITIES.filter((a) => mods[a] != null)
        .map((a) => `${mods[a] > 0 ? "+" : "−"}${Math.abs(mods[a])} ${t(a)}`)
        .join(", "),
    [t]
  );
}

/** Ajuste de VD con signo ("+2", "−1"). */
export function signed(n: number | null): string | null {
  if (n == null) return null;
  return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "+0";
}
