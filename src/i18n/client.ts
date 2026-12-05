import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type AppLocale } from "./config";

/** Idioma de la interfaz leído de la cookie (en el navegador). */
export const readLocaleCookie = (): AppLocale => {
  if (typeof document === "undefined") return DEFAULT_LOCALE;
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
  const value = match ? decodeURIComponent(match[1]) : undefined;
  if (isLocale(value)) return value;
  // Sin cookie, el servidor eligió el idioma por el navegador y lo dejó en <html lang>.
  const htmlLang = document.documentElement.lang;
  return isLocale(htmlLang) ? htmlLang : DEFAULT_LOCALE;
};

/** Guarda el idioma de la interfaz por un año. */
export const writeLocaleCookie = (locale: AppLocale) => {
  // Con HTTPS va con "secure", como el resto de las cookies (ver content/legal/es/cookies.md).
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax${secure}`;
};
