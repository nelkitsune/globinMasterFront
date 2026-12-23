import { http } from "@/lib/http";
import type { EditionCode } from "@/types/content";
import type {
  CraftRule,
  CurseRequest,
  CurseResult,
  MagicCraftOptions,
  MagicCraftRequest,
  MagicCraftResult,
  MundaneCatalog,
  MundaneCraftOptions,
  MundaneCraftRequest,
  MundaneCraftResult,
} from "@/types/crafting";

/** Reglas de fabricación de la edición, con fuente y estado (también las pendientes, que no se usan). */
export const listCraftingRules = async (edition: EditionCode = "PF1E"): Promise<CraftRule[]> =>
  (await http.get<CraftRule[]>("/api/crafting/rules", { params: { edition } })).data;

/** Filas de la Tabla 4-4 y opciones del asistente de objetos mundanos. */
export const getMundaneOptions = async (edition: EditionCode = "PF1E"): Promise<MundaneCraftOptions> =>
  (await http.get<MundaneCraftOptions>("/api/crafting/mundane/options", { params: { edition } })).data;

/** Objetos mundanos para explorar por grupo y subgrupo (página desde 0). Público. */
export const listMundaneItems = async (params: {
  group?: string;
  sub?: string;
  q?: string;
  page?: number;
  size?: number;
  edition?: EditionCode;
}): Promise<MundaneCatalog> =>
  (await http.get<MundaneCatalog>("/api/crafting/mundane/items", { params: { edition: "PF1E", ...params } })).data;

/** Calcula en el servidor (es la autoridad). Público: sin sesión no guarda nada. */
export const calculateMundane = async (body: MundaneCraftRequest): Promise<MundaneCraftResult> =>
  (await http.post<MundaneCraftResult>("/api/crafting/calculate/mundane", body)).data;

/** Tipos de objeto mágico, filas de la Tabla 15-29 y aptitudes del libro para el asistente. */
export const getMagicOptions = async (edition: EditionCode = "PF1E"): Promise<MagicCraftOptions> =>
  (await http.get<MagicCraftOptions>("/api/crafting/magic/options", { params: { edition } })).data;

/** Calcula un objeto mágico en el servidor. Público: sin sesión no guarda nada. */
export const calculateMagic = async (body: MagicCraftRequest): Promise<MagicCraftResult> =>
  (await http.post<MagicCraftResult>("/api/crafting/calculate/magic", body)).data;

/** Tira la maldición de un objeto mágico que salió maldito (R-MAL). Las tiradas que no vengan las hace el servidor. */
export const rollCurse = async (body: CurseRequest): Promise<CurseResult> =>
  (await http.post<CurseResult>("/api/crafting/calculate/curse", body)).data;
