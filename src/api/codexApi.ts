import { http } from "@/lib/http";
import type { AppLocale } from "@/i18n/config";
import { isTypeKind, type CodexKind, type CodexTypeKind } from "@/lib/codex/editions";
import type {
  BookSection,
  CodexFacets,
  CodexFeat,
  CodexFeatDetail,
  CodexPage,
  CodexRule,
  CodexSpell,
  CodexTypeDetail,
  CodexTypeMap,
  FacetCount,
} from "@/types/codex";
import type { EditionCode } from "@/types/content";

/** Parámetros de búsqueda ya en el formato de la API (los arma `lib/codex/query.ts`). */
export type CodexParams = Record<string, string | string[]>;

/** El segmento de la API es el mismo nombre del tipo (`/api/codex/items`…). */
const FACET_TYPE: Record<"spells" | "feats" | "rules", CodexFacets["type"]> = { spells: "SPELL", feats: "FEAT", rules: "RULE" };

/** Las listas van como parámetros repetidos (`books=A&books=B`), que Spring lee como lista. */
function toSearchParams(params: CodexParams): URLSearchParams {
  const out = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value]) if (v !== "") out.append(key, v);
  }
  return out;
}

export type CodexItemOf<K extends CodexKind> = K extends "spells"
  ? CodexSpell
  : K extends "feats"
    ? CodexFeat
    : K extends "rules"
      ? CodexRule
      : K extends CodexTypeKind
        ? CodexTypeMap[K]["card"]
        : never;

export async function searchCodex<K extends CodexKind>(kind: K, params: CodexParams): Promise<CodexPage<CodexItemOf<K>>> {
  const { data } = await http.get<CodexPage<CodexItemOf<K>>>(`/api/codex/${kind}`, { params: toSearchParams(params) });
  return data;
}

/** Id de un resultado de cualquier tipo (los de PF1 completo lo traen en `head`). */
export function codexItemId(item: { id: number } | { head: { id: number } }): number {
  return "head" in item ? item.head.id : item.id;
}

type TypeFacets = {
  edition: CodexFacets["edition"];
  type: CodexFacets["type"];
  total: number;
  withoutSource: number;
  books: CodexFacets["books"];
  groups: Record<string, FacetCount[]>;
};

/** Facetas de un tipo de PF1 completo, con la misma forma que las de conjuros, dotes y reglas. */
function normalize(f: TypeFacets): CodexFacets {
  return {
    ...f,
    schools: [],
    classes: [],
    lists: [],
    descriptors: [],
    tipos: [],
    categories: [],
    bonuses: [],
  };
}

/** Facetas por (edición, tipo, idioma), en memoria durante la sesión: cambian solo al importar contenido. */
const facetCache = new Map<string, Promise<CodexFacets>>();

export function getCodexFacets(edition: EditionCode, kind: CodexKind, locale: string): Promise<CodexFacets> {
  const key = `${edition}|${kind}|${locale}`;
  let cached = facetCache.get(key);
  if (!cached) {
    cached = isTypeKind(kind)
      ? http.get<TypeFacets>(`/api/codex/${kind}/facets`, { params: { edition } }).then((r) => normalize(r.data))
      : http
          .get<CodexFacets>("/api/codex/facets", { params: { edition, type: FACET_TYPE[kind] } })
          .then((r) => ({ ...r.data, groups: {} }));
    cached.catch(() => facetCache.delete(key)); // un error no queda guardado
    facetCache.set(key, cached);
  }
  return cached;
}

export async function getCodexSpell(id: number): Promise<CodexSpell> {
  return (await http.get<CodexSpell>(`/api/codex/spells/${id}`)).data;
}

export async function getCodexFeat(id: number): Promise<CodexFeatDetail> {
  return (await http.get<CodexFeatDetail>(`/api/codex/feats/${id}`)).data;
}

export async function getCodexRule(id: number): Promise<CodexRule> {
  return (await http.get<CodexRule>(`/api/codex/rules/${id}`)).data;
}

/** Ficha de un tipo de PF1 completo; `lang` pide el contenido en un idioma (botón ES/EN). */
export async function getCodexType<K extends CodexTypeKind>(kind: K, id: number, lang?: AppLocale): Promise<CodexTypeDetail<K>> {
  return (await http.get<CodexTypeDetail<K>>(`/api/codex/${kind}/${id}`, { params: lang ? { lang } : undefined })).data;
}

/** Sección de libro (introducción de un capítulo); `lang` la pide en un idioma (botón ES/EN). */
export async function getBookSection(code: string, lang?: AppLocale): Promise<BookSection> {
  return (await http.get<BookSection>(`/api/codex/sections/${code}`, { params: lang ? { lang } : undefined })).data;
}
