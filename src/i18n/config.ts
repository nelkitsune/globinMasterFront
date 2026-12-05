/** Idiomas de la interfaz. El idioma elegido se guarda en la cookie NEXT_LOCALE. */
export const LOCALES = ["es", "en"] as const;
export type AppLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "es";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const isLocale = (value: unknown): value is AppLocale =>
  typeof value === "string" && (LOCALES as readonly string[]).includes(value);

/** Etiqueta BCP 47 para Intl (fechas, números, orden alfabético). */
export const INTL_TAG: Record<AppLocale, string> = { es: "es-AR", en: "en-US" };
