import { EDITIONS, kindsOf } from "@/lib/codex/editions";
import { ROUTES } from "@/lib/routes";

/**
 * Configuración de Google AdSense.
 *
 * Todo sale de variables de compilación (NEXT_PUBLIC_*): sin NEXT_PUBLIC_ADSENSE_CLIENT no se
 * carga ningún script, no se reserva espacio y la CSP queda como siempre. Así el desarrollo, los
 * E2E y Lighthouse no cambian hasta que haya una cuenta aprobada.
 *
 * Los anuncios van en bloques fijos (los automáticos quedan apagados en el panel de AdSense) y
 * solo en las páginas de contenido público: el compendio y las herramientas sin campaña. Nunca en
 * campañas, perfil, login, registro, documentos legales, errores ni ventanas independientes: Google
 * no permite anuncios en pantallas sin contenido propio ni donde los clics accidentales son fáciles.
 */

export type AdPlacement = "compendium" | "tools";

const CLIENT_RE = /^ca-pub-\d{10,20}$/;

/** El ID de cliente (ca-pub-…), o "" si los anuncios están apagados o el valor no es válido. */
export function adsClient(): string {
  const client = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim();
  return CLIENT_RE.test(client) ? client : "";
}

export const adsEnabled = (): boolean => adsClient() !== "";

/** El ID de editor (pub-…), el que va en ads.txt. */
export const adsPublisherId = (): string => adsClient().replace(/^ca-/, "");

/** El ID del bloque de cada ubicación, o "" si no está configurado. */
export function adSlot(placement: AdPlacement): string {
  const raw =
    placement === "compendium"
      ? process.env.NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM
      : process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOLS;
  const slot = (raw ?? "").trim();
  return /^\d{5,20}$/.test(slot) ? slot : "";
}

/** Listas y fichas del Codex de todas las ediciones (las portadas de cada sistema no llevan). */
const COMPENDIUM = EDITIONS.flatMap((e) => kindsOf(e.code).map((k) => ROUTES.codex.list(e.slug, k)));
const TOOLS = [ROUTES.tools.initiative, ROUTES.tools.dice, ROUTES.tools.crafting];

const within = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/**
 * Qué ubicación de anuncios corresponde a una ruta, o null si la ruta no lleva anuncios.
 * `search`: la query de la URL (con o sin "?").
 */
export function adPlacementFor(pathname: string, search: string | URLSearchParams = ""): AdPlacement | null {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  // Con ?campana= la herramienta muestra datos de una campaña: es contenido privado.
  if (params.has("campana")) return null;
  if (COMPENDIUM.some((base) => within(pathname, base))) return "compendium";
  if (TOOLS.includes(pathname as (typeof TOOLS)[number])) return "tools";
  return null;
}

/** Hosts de Google que usan los anuncios y el mensaje de consentimiento (para la CSP). */
export const AD_FRAME_HOSTS = [
  "https://*.googlesyndication.com",
  "https://*.doubleclick.net",
  "https://www.google.com",
  "https://*.adtrafficquality.google",
  "https://fundingchoicesmessages.google.com",
];

export const AD_CONNECT_HOSTS = [
  "https://*.google.com",
  "https://*.googlesyndication.com",
  "https://*.doubleclick.net",
  "https://*.adtrafficquality.google",
  "https://fundingchoicesmessages.google.com",
];

export const ADSENSE_SCRIPT = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
