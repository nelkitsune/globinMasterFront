import { http } from "@/lib/http";
import type { Localizable, ReadOptions, Translations } from "@/types/content";
import type { FeatBookTable } from "@/types/codex";
import { ROUTES } from "@/lib/routes";

// ==== Tipos de respuesta paginada ====
export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  empty: boolean;
  first: boolean;
  last: boolean;
}

// ==== Enums de tipos de dotes (alineados con backend) ====
export type FeatType =
  | "GENERAL"
  | "ARTISTICAS"
  | "COOPERATIVAS"
  | "AGALLAS"
  | "COMBATE"
  | "ESTILO"
  | "CREACION_DE_OBJETOS"
  | "CRITICO"
  | "METAMAGICAS"
  | "RACIAL";

// ==== Modelo UI preexistente ====

export interface PrereqUI {
  tipo: string;
  atributo?: string;
  valor?: number;
  nombre?: string;
  href?: string;
  featId?: number;
}

export interface Feat extends Localizable {
  id?: number;
  name: string;
  code: string;
  description: string;
  /** Prerrequisitos tal como figuran en el libro. */
  prerequisitesText?: string;
  benefit: string;
  special?: string;
  source?: string;
  tipo: string[];
  normal?: string;
  /** Tablas del libro dentro de los campos (solo el español del libro básico; V78). */
  bookTables?: FeatBookTable[];
  /** Todas las condiciones juntas (para listados). No sirve para mostrar alternativas: usá `prereqTree`. */
  prereqGroups?: PrereqUI[];
  /**
   * Grupos de prerrequisitos: entre grupos rige "y"; dentro de un grupo, "o" (alternativas). Ej.: Fue 13
   * y (Ataque poderoso o Soltura con un arma) son dos grupos, el segundo con dos condiciones.
   */
  prereqTree?: PrereqUI[][];
  ownerUserId?: number | null;
  ownerUsername?: string | null;
  ownerUserCode?: string | null;
}

// ==== Tipos de API (del punto 1) ====

export type PrereqKind =
  | "FEAT"
  | "RACE"
  | "CLASS"
  | "ALIGNMENT"
  | "CHAR_LEVEL"
  | "CLASS_LEVEL"
  | "CASTER_LEVEL"
  | "CAN_CAST"
  | "KNOWN_SPELL"
  | "ABILITY_SCORE"
  | "BAB"
  | "SKILL_RANKS"
  | "SIZE"
  | "DEITY"
  | "TAG";

export interface ApiPrereqCondition {
  kind: PrereqKind;
  target: string | null;
  intValue: number | null;
  featId: number | null;
  /** Nombre de la dote requerida, en el idioma pedido (solo en las respuestas). */
  featName?: string | null;
}

export interface ApiPrereqGroup {
  groupIndex: number;
  conditions: ApiPrereqCondition[];
}

/** Dote tal como la devuelve la API (FeatsResponse). */
export interface ApiFeat extends Localizable {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  prerequisitesText?: string | null;
  source?: string | null;
  benefit?: string | null;
  special?: string | null;
  normal?: string | null;
  bookTables?: FeatBookTable[] | null;
  tipo: FeatType[];
  prereqGroups: ApiPrereqGroup[];
  ownerUserId?: number | null;
  ownerUsername?: string | null;
  ownerUserCode?: string | null;
}

/** Textos de una dote en un idioma (FeatTextDto). */
export interface FeatText {
  name: string;
  description?: string | null;
  prerequisitesText?: string | null;
  benefit?: string | null;
  normal?: string | null;
  special?: string | null;
  source?: string | null;
}

const buildFeatHref = (id: number) => ROUTES.pf.feat(id);

const mapConditionToUI = (c: ApiPrereqCondition): PrereqUI => {
  switch (c.kind) {
    case "ABILITY_SCORE":
      return {
        tipo: "ABILITY_SCORE",
        atributo: c.target ?? undefined,
        valor: c.intValue ?? undefined,
      };

    case "BAB":
      return {
        tipo: "BAB",
        valor: c.intValue ?? undefined,
      };

    case "FEAT": {
      const id = c.featId ?? undefined;
      return {
        tipo: "FEAT",
        nombre: c.featName ?? c.target ?? undefined,
        href: id != null ? buildFeatHref(id) : undefined,
        featId: id,
      };
    }

    case "CHAR_LEVEL":
    case "CLASS_LEVEL":
    case "CASTER_LEVEL":
    case "SKILL_RANKS":
      return {
        tipo: c.kind,
        valor: c.intValue ?? undefined,
        nombre: c.target ?? undefined,
      };

    case "RACE":
    case "CLASS":
    case "ALIGNMENT":
    case "SIZE":
    case "DEITY":
    case "TAG":
    case "KNOWN_SPELL":
    case "CAN_CAST":
      return {
        tipo: c.kind,
        nombre: c.target ?? undefined,
        valor: c.intValue ?? undefined,
      };

    default:
      return {
        tipo: c.kind ?? "UNKNOWN",
        nombre: c.target ?? undefined,
        valor: c.intValue ?? undefined,
      };
  }
};
/** Grupos en orden, cada uno con sus condiciones (alternativas entre sí). Los grupos vacíos se descartan. */
export const prereqTreeOf = (groups: ApiPrereqGroup[] | undefined): PrereqUI[][] =>
  [...(groups ?? [])]
    .sort((a, b) => a.groupIndex - b.groupIndex)
    .map((g) => (g.conditions ?? []).map((c) => mapConditionToUI(c)))
    .filter((g) => g.length > 0);

/** Todas las condiciones en una lista: pierde qué condiciones son alternativas (solo para resúmenes). */
const flattenPrereqs = (groups: ApiPrereqGroup[] | undefined): PrereqUI[] => prereqTreeOf(groups).flat();
export const mapApiFeatToUI = (f: ApiFeat): Feat => ({
  id: f.id,
  name: f.name,
  code: f.code,
  alternateName: f.alternateName ?? null,
  description: f.description ?? "",
  prerequisitesText: f.prerequisitesText ?? undefined,
  benefit: f.benefit ?? "",
  special: f.special ?? undefined,
  normal: f.normal ?? undefined,
  bookTables: f.bookTables ?? undefined,
  source: f.source ?? undefined,
  tipo: Array.isArray(f.tipo) ? f.tipo : (f.tipo ? [f.tipo] : []),
  prereqGroups: flattenPrereqs(f.prereqGroups),
  prereqTree: prereqTreeOf(f.prereqGroups),
  ownerUserId: f.ownerUserId ?? null,
  ownerUsername: f.ownerUsername ?? null,
  ownerUserCode: f.ownerUserCode ?? null,
  contentLocale: f.contentLocale,
  availableLocales: f.availableLocales,
  edition: f.edition,
});

// ==== Lecturas (devuelven UI) ====
/** Tamaño de página por defecto y máximo aceptado por el backend. */
export const FEATS_PAGE_SIZE = 12;

/** Dotes oficiales paginadas, con filtro opcional por tipo y por nombre. */
export const getFeats = async (
  page: number = 0,
  size: number = FEATS_PAGE_SIZE,
  types?: FeatType[],
  q?: string
): Promise<PaginatedResponse<Feat>> => {
  const params = new URLSearchParams({
    page: String(page),
    size: String(Math.min(Math.max(Math.floor(size), 1), 50)),
  });
  const selected = (types ?? []).filter(Boolean);
  if (selected.length > 0) params.append("tipos", selected.join(","));
  if (q?.trim()) params.append("q", q.trim());

  const res = await http.get<PaginatedResponse<ApiFeat>>(`/api/feats?${params.toString()}`);
  return { ...res.data, content: (res.data.content ?? []).map((f) => mapApiFeatToUI(f)) };
};

/** Ficha de una dote. `lang` la pide en otro idioma que el de la interfaz. */
export const getFeatById = async (id: number, opts: ReadOptions = {}): Promise<Feat> => {
  const res = await http.get<ApiFeat>(`/api/feats/${id}`, { params: opts.lang ? { lang: opts.lang } : undefined });
  return mapApiFeatToUI(res.data);
};

/** Textos guardados por idioma, para el formulario de edición (dueño o ADMIN). */
export const getFeatTranslations = async (id: number): Promise<Translations<FeatText>> =>
  (await http.get<Translations<FeatText>>(`/api/feats/${id}/translations`)).data;

export const deleteFeat = async (id: number): Promise<void> => {
  await http.delete(`/api/feats/${id}`);
};

// ===== Homebrew Feats Functions =====

export const listMyHomebrewFeats = async (): Promise<Feat[]> => {
  const response = await http.get<ApiFeat[]>("/api/feats/mine");
  return response.data.map((f) => mapApiFeatToUI(f));
};

// ===== Edición (formulario compartido por contenido casero y administración) =====

/** Cuerpo que espera el backend en POST/PUT /api/feats (FeatsRequest). */
export interface FeatPayload {
  code: string;
  tipo: FeatType[];
  prereqGroups: ApiPrereqGroup[];
  /** Solo un administrador puede crear dotes oficiales. */
  official?: boolean;
  translations: Translations<FeatText>;
}

/** Dote tal como la devuelve el backend, con los grupos de prerrequisitos intactos. */
export const getRawFeat = async (id: number): Promise<ApiFeat> => (await http.get<ApiFeat>(`/api/feats/${id}`)).data;

export const saveFeat = async (id: number | null, payload: FeatPayload): Promise<Feat> => {
  const res = id ? await http.put<ApiFeat>(`/api/feats/${id}`, payload) : await http.post<ApiFeat>("/api/feats", payload);
  return mapApiFeatToUI(res.data);
};
