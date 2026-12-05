"use client";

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
 * Botón ES/EN de las fichas de contenido. Solo aparece si el contenido existe en los dos
 * idiomas; si existe en uno solo y no es el de la interfaz, muestra un aviso.
 */
export function ContentLanguageToggle({ item, onChange, disabled, className }: Props) {
  const t = useTranslations("content");
  const uiLocale = useLocale() as AppLocale;
  const available = item.availableLocales ?? [];
  const shown = item.contentLocale ?? uiLocale;

  if (available.length < 2) {
    if (!item.contentLocale || item.contentLocale === uiLocale) return null;
    return (
      <Alert tone="info" className={className}>
        {t("onlyIn", { lang: t(`languageName.${item.contentLocale}`) })}
      </Alert>
    );
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2 text-sm", className)}>
      <span className="text-ink-faint">{t("readIn")}</span>
      <div role="group" aria-label={t("readIn")} className="inline-flex rounded-full border border-line bg-paper p-0.5">
        {LOCALES.map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            disabled={disabled}
            aria-pressed={code === shown}
            onClick={() => onChange(code === uiLocale ? undefined : code)}
            className={cn(
              "rounded-full px-3 py-1 font-semibold transition-colors",
              code === shown ? "bg-moss-600 text-vellum" : "text-ink-soft hover:bg-moss-50 hover:text-ink"
            )}
          >
            {t(`languageName.${code}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
