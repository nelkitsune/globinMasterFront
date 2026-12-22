import { NextResponse, type NextRequest } from "next/server";
import { adsEnabled } from "@/lib/ads/config";
import { buildCsp, createNonce } from "@/lib/csp";
import { CODEX_KINDS, INTRO_KINDS, KIND_SEGMENT, editionBySlug, kindsOf } from "@/lib/codex/editions";
import { isLegalDoc } from "@/lib/legalDocList";
import { PRIVATE_PREFIXES, ROUTES } from "@/lib/routes";

/** Las rutas que necesitan sesión están en PRIVATE_PREFIXES; las demás (biblioteca, herramientas, login) son públicas. */

/**
 * Corre en cada página (no en /api, /auth ni en los archivos estáticos):
 * 1. Sin la cookie de sesión, las rutas privadas redirigen al login antes de renderizar nada.
 *    Solo mira si la cookie existe: la valida el backend en cada petición, y si venció, el
 *    front cierra la sesión al recibir el 401.
 * 2. Un documento legal que no existe, o un tipo del Codex que la edición no tiene (las clases de
 *    D&D, por ejemplo), responde 404. La página no puede hacerlo: el loading.tsx de la raíz hace
 *    que el cuerpo salga en streaming con el 200 ya enviado.
 * 3. Genera el nonce de la petición y la Content-Security-Policy. Next lee la CSP de los
 *    headers de la petición y le pone el nonce a sus propios scripts.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Las herramientas son públicas, pero con ?campana= muestran datos de la campaña: piden sesión.
  const isCampaignTool = /^\/(herramientas|ventana)\//.test(pathname) && request.nextUrl.searchParams.has("campana");
  const isPrivate = isCampaignTool || PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isPrivate && !request.cookies.has("gm_session")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  const legal = /^\/legal\/([^/]+)\/?$/.exec(pathname);
  const notFound = (legal !== null && !isLegalDoc(legal[1])) || missingCodexKind(pathname);

  const nonce = createNonce();
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development", { ads: adsEnabled() });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  // Para el 404 se reescribe a una ruta que no existe: Next muestra not-found.tsx con estado 404
  // y la URL del navegador no cambia.
  const response = notFound
    ? NextResponse.rewrite(new URL("/_documento-inexistente", request.url), { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

/** /biblioteca/<edición>/<tipo>[/…] de una edición desconocida o de un tipo que esa edición no tiene. */
function missingCodexKind(pathname: string): boolean {
  const m = /^\/biblioteca\/([^/]+)\/([^/]+)(\/.*)?$/.exec(pathname);
  // El contenido casero también tiene carpetas con el nombre de un tipo (/objetos/[id]): no es una edición.
  if (!m || `/biblioteca/${m[1]}` === ROUTES.library.homebrew) return false;
  const kind = CODEX_KINDS.find((k) => KIND_SEGMENT[k] === m[2]);
  if (!kind) return false; // otra ruta de la biblioteca (o la redirección de /biblioteca/pathfinder/…)
  const edition = editionBySlug(m[1]);
  if (!edition || !kindsOf(edition.code).includes(kind)) return true;
  // Las introducciones de capítulo son del libro básico de PF1 (en otra edición, las dotes sí existen).
  return m[3] === "/introduccion" && (!INTRO_KINDS.includes(kind) || edition.code !== "PF1E");
}

export const config = {
  // Todo menos el proxy al backend, los archivos de Next y los estáticos con extensión.
  matcher: ["/((?!api/|auth/|media/|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
