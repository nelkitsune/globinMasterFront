"use client";

import { useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { LOCALES, type AppLocale } from "@/i18n/config";
import type { Localizable } from "@/types/content";
import { Alert } from "@/components/ui";

type Props = {
  item: Localizable;
  /** Se llama con el idioma elegido; `undefined` vuelve al idioma de la interfaz. */
  onChange: (lang: AppLocale | undefined) => void;
  disabled?: boolean;
  className?: string;
};

/**
 * Botón ES/EN de las fichas de contenido. Siempre muestra los dos idiomas: el que no tiene traducción
 * queda deshabilitado (el contenido de PF1 sin traducción oficial va solo en inglés y no se traduce).
 * Si el contenido no existe en el idioma de la interfaz, además lo avisa arriba.
 */
export function ContentLanguageToggle({ item, onChange, disabled, className }: Props) {
  const t = useTranslations("content");
  const uiLocale = useLocale() as AppLocale;
  const hintId = useId();
  const available = item.availableLocales?.length ? item.availableLocales : item.contentLocale ? [item.contentLocale] : [];
  if (available.length === 0) return null; // contenido sin información de idioma (no debería pasar)
  const shown = item.contentLocale ?? uiLocale;
  const missing = LOCALES.filter((code) => !available.includes(code));

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {!available.includes(uiLocale) ? <Alert tone="info">{t(`notTranslated.${uiLocale}`)}</Alert> : null}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-faint">{t("readIn")}</span>
        <div role="group" aria-label={t("readIn")} className="inline-flex rounded-full border border-line bg-paper p-0.5">
          {LOCALES.map((code) => {
            const unavailable = !available.includes(code);
            return (
              <button
                key={code}
                type="button"
                lang={code}
                disabled={disabled || unavailable}
                aria-pressed={code === shown}
                aria-describedby={unavailable ? `${hintId}-${code}` : undefined}
                title={unavailable ? t(`unavailable.${code}`) : undefined}
                onClick={() => onChange(code === uiLocale ? undefined : code)}
                className={cn(
                  "rounded-full px-3 py-1 font-semibold transition-colors",
                  code === shown
                    ? "bg-moss-600 text-vellum"
                    : unavailable
                      ? "cursor-not-allowed text-ink-faint line-through decoration-1"
                      : "text-ink-soft hover:bg-moss-50 hover:text-ink"
                )}
              >
                {t(`languageName.${code}`)}
              </button>
            );
          })}
        </div>
        {missing.map((code) => (
          <span key={code} id={`${hintId}-${code}`} className="text-xs text-ink-faint">
            {t(`unavailable.${code}`)}
          </span>
        ))}
      </div>
    </div>
  );
}
