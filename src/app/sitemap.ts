import type { MetadataRoute } from "next";
import { BACKEND_URL } from "@/lib/http";
import { LEGAL_DOCS } from "@/lib/legalDocList";
import { ROUTES } from "@/lib/routes";
import { siteUrl } from "@/lib/siteUrl";

/**
 * /sitemap.xml: las páginas públicas, los documentos legales y cada ficha del compendio oficial.
 * Las fichas se piden al backend; si no responde, el sitemap sale igual con las páginas fijas.
 * Se arma al pedirlo (al compilar la imagen no hay backend) y las listas quedan en caché una hora.
 */
export const dynamic = "force-dynamic";

const FETCH_TIMEOUT_MS = 5000;

async function getJson<T>(path: string): Promise<T | undefined> {
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    return res.ok ? ((await res.json()) as T) : undefined;
  } catch {
    return undefined;
  }
}

async function featIds(): Promise<number[]> {
  const ids: number[] = [];
  for (let page = 0; page < 100; page++) {
    const data = await getJson<{ content?: Array<{ id: number }>; last?: boolean }>(
      `/api/feats?page=${page}&size=50&official=true`,
    );
    if (!data?.content) break;
    ids.push(...data.content.map((f) => f.id));
    if (data.last !== false) break;
  }
  return ids;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const fixed = [
    ROUTES.home,
    ROUTES.about,
    ROUTES.library.index,
    ROUTES.library.pathfinder,
    ROUTES.pf.spells,
    ROUTES.pf.feats,
    ROUTES.pf.rules,
    ROUTES.tools.index,
    ROUTES.tools.initiative,
    ROUTES.tools.dice,
    "/legal",
    ...LEGAL_DOCS.map((d) => `/legal/${d}`),
  ];
  const [spells, rules, feats] = await Promise.all([
    getJson<Array<{ id: number }>>("/api/magic/spells?official=true"),
    getJson<Array<{ id: number }>>("/api/rules?official=true"),
    featIds(),
  ]);
  const pages = [
    ...fixed,
    ...(spells ?? []).map((s) => ROUTES.pf.spell(s.id)),
    ...feats.map((id) => ROUTES.pf.feat(id)),
    ...(rules ?? []).map((r) => ROUTES.pf.rule(r.id)),
  ];
  return pages.map((p) => ({ url: `${base}${p === "/" ? "" : p}` }));
}
