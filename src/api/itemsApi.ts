import { http } from "@/lib/http";
import type { CodexItem } from "@/types/codex";
import type { ReadOptions, Translations } from "@/types/content";
import type { ItemRequest, ItemResponse, ItemText } from "@/types/items";

const ITEMS_API = "/api/items";

/** Objetos caseros propios (tarjetas, como las del Codex). */
export const listMyItems = async (): Promise<CodexItem[]> => (await http.get<CodexItem[]>(`${ITEMS_API}/mine`)).data;

export const getItem = async (id: number, opts: ReadOptions = {}): Promise<ItemResponse> =>
  (await http.get<ItemResponse>(`${ITEMS_API}/${id}`, { params: opts.lang ? { lang: opts.lang } : undefined })).data;

/** Textos guardados por idioma: para editar un casero o duplicar uno oficial. */
export const getItemTranslations = async (id: number): Promise<Translations<ItemText>> =>
  (await http.get<Translations<ItemText>>(`${ITEMS_API}/${id}/translations`)).data;

export const createItem = async (req: ItemRequest): Promise<ItemResponse> =>
  (await http.post<ItemResponse>(ITEMS_API, req)).data;

export const updateItem = async (id: number, req: ItemRequest): Promise<ItemResponse> =>
  (await http.put<ItemResponse>(`${ITEMS_API}/${id}`, req)).data;

export const deleteItem = async (id: number): Promise<void> => {
  await http.delete(`${ITEMS_API}/${id}`);
};
