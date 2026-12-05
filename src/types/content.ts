import type { AppLocale } from "@/i18n/config";

/**
 * Campos que trae todo contenido bilingüe (conjuros, dotes, reglas). Los textos llegan
 * resueltos en el idioma pedido; si falta alguno, el backend usa el del otro idioma.
 */
export interface Localizable {
  /** Nombre en el otro idioma, si existe. */
  alternateName?: string | null;
  /** Idioma en que vinieron los textos. Si difiere del pedido, la ficha avisa. */
  contentLocale?: AppLocale;
  /** Idiomas en los que existe el contenido. */
  availableLocales?: AppLocale[];
}

/** Textos por idioma, tal como se envían al guardar y se leen en /{id}/translations. */
export type Translations<T> = Partial<Record<AppLocale, T>>;

/** Opciones de lectura de una ficha: `lang` pide el contenido en otro idioma que la interfaz. */
export type ReadOptions = { lang?: AppLocale };
