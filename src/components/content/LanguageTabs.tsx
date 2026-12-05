"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { LOCALES, type AppLocale } from "@/i18n/config";

type Props = {
  value: AppLocale;
  onChange: (lang: AppLocale) => void;
  /** Idiomas que ya tienen texto cargado (muestran un punto). */
  filled: Partial<Record<AppLocale, boolean>>;
  /** Idiomas con errores de validación. */
  invalid?: Partial<Record<AppLocale, boolean>>;
  className?: string;
};

/** Pestañas ES/EN para los campos traducibles de los formularios de contenido. */
export function LanguageTabs({ value, onChange, filled, invalid = {}, className }: Props) {
  const t = useTranslations("content");
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <div role="tablist" aria-label={t("textsLanguage")} className="inline-flex rounded-[var(--radius-control)] border border-line-strong bg-vellum p-0.5">
        {LOCALES.map((code) => (
          <button
            key={code}
            type="button"
            role="tab"
            aria-selected={code === value}
            onClick={() => onChange(code)}
            className={cn(
              "flex items-center gap-2 rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-sm font-semibold transition-colors",
              code === value ? "bg-paper text-ink shadow-sm" : "text-ink-soft hover:text-ink",
              invalid[code] && "text-blood"
            )}
          >
            {t(`languageName.${code}`)}
            <span
              aria-hidden="true"
              className={cn("h-2 w-2 rounded-full", invalid[code] ? "bg-blood" : filled[code] ? "bg-moss-500" : "bg-line-strong")}
            />
            <span className="sr-only">{filled[code] ? t("hasTexts") : t("noTexts")}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-faint">{t("translationsHint")}</p>
    </div>
  );
}
