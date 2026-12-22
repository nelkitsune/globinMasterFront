import type { MetadataRoute } from "next";
import { TYPE_KINDS, type CodexTypeKind } from "@/lib/codex/editions";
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

/** Ids de una lista del Codex, página por página (entrega hasta 50 por página). */
async function codexIds(kind: CodexTypeKind | "rules"): Promise<number[]> {
  const ids: number[] = [];
  for (let page = 0; page < 200; page++) {
    const data = await getJson<{ items?: Array<{ id?: number; head?: { id: number } }>; total?: number }>(
      `/api/codex/${kind}?edition=PF1E&size=50&page=${page}`,
    );
    if (!data?.items?.length) break;
    ids.push(...data.items.map((i) => i.head?.id ?? i.id!));
    if (ids.length >= (data.total ?? 0)) break;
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
    ...TYPE_KINDS.map((k) => ROUTES.codex.list("pf1", k)),
    ROUTES.pf.skillsIntro,
    ROUTES.pf.featsIntro,
    ROUTES.pf.itemsIntro,
    ROUTES.tools.index,
    ROUTES.tools.initiative,
    ROUTES.tools.dice,
    ROUTES.tools.crafting,
    "/legal",
    ...LEGAL_DOCS.map((d) => `/legal/${d}`),
  ];
  const [spells, rules, feats, ...types] = await Promise.all([
    getJson<Array<{ id: number }>>("/api/magic/spells?official=true"),
    // Las reglas, del Codex: no lista las páginas que reemplaza una habilidad (redirigen a su ficha).
    codexIds("rules"),
    featIds(),
    ...TYPE_KINDS.map(codexIds),
  ]);
  const pages = [
    ...fixed,
    ...(spells ?? []).map((s) => ROUTES.pf.spell(s.id)),
    ...feats.map((id) => ROUTES.pf.feat(id)),
    ...rules.map((id) => ROUTES.pf.rule(id)),
    ...TYPE_KINDS.flatMap((k, i) => types[i].map((id) => ROUTES.codex.item("pf1", k, id))),
  ];
  return pages.map((p) => ({ url: `${base}${p === "/" ? "" : p}` }));
}
