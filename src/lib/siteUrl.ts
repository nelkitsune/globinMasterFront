/**
 * Origen público del sitio (https://dominio, sin barra final), para el sitemap y robots.txt.
 * Es una variable de compilación: NEXT_PUBLIC_SITE_URL. Sin ella se usa el de desarrollo.
 */
export function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  return /^https?:\/\/[^\s/]+$/.test(raw) ? raw : "http://localhost:3000";
}
