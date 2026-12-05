import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { BACKEND_URL } from "@/lib/http";

/** Tiempo máximo de una lectura desde el servidor. Si se pasa, la página carga el dato en el navegador. */
const SERVER_FETCH_TIMEOUT_MS = 3000;

/**
 * Lectura de la API desde el servidor de Next, para renderizar las fichas con el contenido ya
 * incluido en el HTML (mejor LCP y metadatos con el nombre real).
 *
 * Manda el idioma de la interfaz y, si hay sesión, la cookie gm_session: el contenido casero solo
 * lo ve su autor o los miembros de una campaña. Es un GET, así que el backend no pide CSRF.
 *
 * Nunca lanza: ante cualquier error (404, 403, backend caído, demora) devuelve undefined y el
 * componente de cliente hace la carga de siempre, con sus estados de error y "no encontrado".
 */
export async function serverGet<T>(path: string): Promise<T | undefined> {
  try {
    const [locale, store] = await Promise.all([getLocale(), cookies()]);
    const session = store.get("gm_session")?.value;
    const res = await fetch(`${BACKEND_URL}${path}`, {
      headers: {
        Accept: "application/json",
        "Accept-Language": locale,
        ...(session ? { Cookie: `gm_session=${session}` } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(SERVER_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return undefined;
    return (await res.json()) as T;
  } catch {
    return undefined;
  }
}

/** Id numérico positivo de una ruta dinámica, o undefined. */
export function parseId(raw: string): number | undefined {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

/** Recorta un texto para la meta descripción (~155 caracteres, sin cortar palabras). */
export function metaDescription(text: string | null | undefined, max = 155): string | undefined {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return undefined;
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : cut.length)}…`;
}
