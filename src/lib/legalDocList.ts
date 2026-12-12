/**
 * Slugs de los documentos legales (content/legal/es/<slug>.md). Está separado de legalDocs.ts
 * porque el middleware también lo usa y ahí no se puede importar node:fs.
 * Si agregás uno, sumalo acá y en messages (legal.docs.<slug>).
 */
export const LEGAL_DOCS = [
  "terminos",
  "privacidad",
  "cookies",
  "propiedad-intelectual",
  "licencias",
  "normas-comunidad",
  "eliminacion-cuenta",
] as const;

export type LegalDocSlug = (typeof LEGAL_DOCS)[number];

export const isLegalDoc = (slug: string): slug is LegalDocSlug => (LEGAL_DOCS as readonly string[]).includes(slug);
