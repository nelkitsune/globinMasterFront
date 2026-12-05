import { http } from "@/lib/http";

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

export interface Feat {
  id?: number;
  name: string;
  code: string;
  originalName?: string;
  descripcion: string;
  benefit: string;
  special?: string;
  source?: string;
  tipo: string[];
  normal?: string;
  prereqGroups?: PrereqUI[];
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
}

export interface ApiPrereqGroup {
  groupIndex: number;
  conditions: ApiPrereqCondition[];
}

export interface ApiFeat {
  id: number;
  name: string;
  originalName?: string;
  original_name?: string;
  code: string;
  descripcion: string;
  description?: string;
  source?: string | null;
  benefit: string;
  beneficio?: string;
  special?: string | null;
  especial?: string | null;
  normal?: string | null;
  tipo: string[];
  prereqGroups: ApiPrereqGroup[];
  ownerUserId?: number | null;
  owner_user_id?: number | null;
  userId?: number | null;
  user_id?: number | null;
  ownerUsername?: string | null;
  owner_username?: string | null;
  username?: string | null;
  ownerUserCode?: string | null;
  owner_user_code?: string | null;
  user_code?: string | null;
  createdBy?: {
    id?: number | null;
    username?: string | null;
    user_code?: string | null;
  } | null;
  creator?: {
    id?: number | null;
    username?: string | null;
    user_code?: string | null;
  } | null;
}

const buildFeatHref = (id: number) => `/dotes/${id}`;

const mapConditionToUI = (c: ApiPrereqCondition, idToName?: Record<number, string>): PrereqUI => {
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
        nombre: id != null ? idToName?.[id] : c.target ?? undefined,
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
const flattenPrereqs = (groups: ApiPrereqGroup[] | undefined, idToName?: Record<number, string>): PrereqUI[] => {
  if (!groups || groups.length === 0) return [];
  const ordered = [...groups].sort((a, b) => a.groupIndex - b.groupIndex);
  return ordered.flatMap(g => (g.conditions ?? []).map(c => mapConditionToUI(c, idToName)));
};
export const mapApiFeatToUI = (f: ApiFeat, idToName?: Record<number, string>): Feat => ({
  id: f.id,
  name: f.name,
  code: f.code,
  originalName: f.originalName ?? f.original_name,
  descripcion: f.descripcion ?? f.description ?? "",
  benefit: f.benefit ?? f.beneficio ?? "",
  special: f.special ?? f.especial ?? undefined,
  normal: f.normal ?? undefined,
  source: f.source ?? undefined,
  tipo: Array.isArray(f.tipo) ? f.tipo : (f.tipo ? [f.tipo] : []),
  prereqGroups: flattenPrereqs(f.prereqGroups, idToName),
  ownerUserId: f.ownerUserId ?? f.owner_user_id ?? f.userId ?? f.user_id ?? f.createdBy?.id ?? f.creator?.id ?? null,
  ownerUsername: f.ownerUsername ?? f.owner_username ?? f.username ?? f.createdBy?.username ?? f.creator?.username ?? null,
  ownerUserCode: f.ownerUserCode ?? f.owner_user_code ?? f.user_code ?? f.createdBy?.user_code ?? f.creator?.user_code ?? null,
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
    sort: "name,asc",
  });
  const selected = (types ?? []).filter(Boolean);
  if (selected.length > 0) params.append("tipos", selected.join(","));
  if (q?.trim()) params.append("q", q.trim());

  const res = await http.get<PaginatedResponse<ApiFeat>>(`/api/feats?${params.toString()}`);
  return { ...res.data, content: (res.data.content ?? []).map((f) => mapApiFeatToUI(f)) };
};

const fetchFeatNamesByIds = async (ids: number[]): Promise<Record<number, string>> => {
  const uniq = Array.from(new Set(ids.filter(Boolean)));
  if (uniq.length === 0) return {};
  const pairs = await Promise.all(
    uniq.map(async id => {
      try {
        const r = await http.get<ApiFeat>(`/api/feats/${id}`);
        return [id, r.data.name] as [number, string];
      } catch {
        return [id, undefined] as [number, string | undefined];
      }
    })
  );
  return Object.fromEntries(pairs.filter(([, name]) => typeof name === "string")) as Record<number, string>;
};

export const getFeatById = async (id: number): Promise<Feat> => {
  const res = await http.get<ApiFeat>(`/api/feats/${id}`);
  const apiFeat = res.data;
  const referencedIds: number[] = (apiFeat.prereqGroups ?? [])
    .flatMap(g => (g.conditions ?? []).map(c => c.featId).filter((v): v is number => v != null));
  const idToName = await fetchFeatNamesByIds(referencedIds);
  return mapApiFeatToUI(apiFeat, idToName);
};



export const deleteFeat = async (id: number): Promise<void> => {
  await http.delete(`/api/feats/${id}`);
};

// ===== Homebrew Feats Functions =====

export const listMyHomebrewFeats = async (): Promise<Feat[]> => {
  const response = await http.get<ApiFeat[]>("/api/feats/mine");
  return response.data.map((f) => mapApiFeatToUI(f));
};

export const addHomebrewFeatToCampaign = async (
  featId: number,
  campaignId: number
): Promise<void> => {
  await http.post(`/api/feats/${featId}/campaigns/${campaignId}`);
};

export const listHomebrewFeatsByCampaign = async (
  campaignId: number
): Promise<Feat[]> => {
  const response = await http.get<ApiFeat[]>(
    `/api/feats/campaigns/${campaignId}/homebrew`
  );
  return response.data.map((f) => mapApiFeatToUI(f));
};

export const removeHomebrewFeatFromCampaign = async (
  campaignId: number,
  featId: number
): Promise<void> => {
  await http.delete(`/api/feats/campaigns/${campaignId}/${featId}`);
};


// ===== Edición (formulario compartido por contenido casero y administración) =====

/** Cuerpo que espera el backend en POST/PUT /api/feats (FeatsRequest). */
export interface FeatPayload {
  name: string;
  originalName: string;
  code: string;
  source: string;
  benefit: string;
  special?: string | null;
  descripcion?: string | null;
  normal?: string | null;
  tipo: FeatType[];
  prereqGroups: ApiPrereqGroup[];
  /** Solo un administrador puede crear dotes oficiales. */
  official?: boolean;
}

/** Dote tal como la devuelve el backend, con los grupos de prerrequisitos intactos. */
export const getRawFeat = async (id: number): Promise<ApiFeat> => (await http.get<ApiFeat>(`/api/feats/${id}`)).data;

export const saveFeat = async (id: number | null, payload: FeatPayload): Promise<Feat> => {
  const res = id ? await http.put<ApiFeat>(`/api/feats/${id}`, payload) : await http.post<ApiFeat>("/api/feats", payload);
  return mapApiFeatToUI(res.data);
};
