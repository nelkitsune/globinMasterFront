import { http } from "@/lib/http";
import type { Localizable, ReadOptions, Translations } from "@/types/content";

/** Conjuro tal como lo devuelve la API, con los textos en el idioma pedido. */
export interface Spell extends Localizable {
    id?: number;
    name: string;
    schoolCode?: string;
    schoolName?: string;
    subschoolId?: number | null;
    subschoolCode?: string | null;
    subschoolName?: string | null;
    target?: string;
    castingTime?: string;
    rangeText?: string;
    areaText?: string;
    durationText?: string;
    savingThrow?: string;
    spellResistance?: boolean;
    componentsV?: boolean;
    componentsS?: boolean;
    componentsM?: boolean;
    componentsF?: boolean;
    componentsDf?: boolean;
    materialDesc?: string;
    focusDesc?: string;
    divineFocusDesc?: string;
    description?: string;
    summary?: string;
    source?: string;
    classLevels?: Record<string, number>;
    ownerUserId?: number | null;
    ownerUsername?: string | null;
    ownerUserCode?: string | null;
}

/** Textos de un conjuro en un idioma (SpellTextDto del backend). */
export interface SpellText {
    name: string;
    castingTime?: string | null;
    rangeText?: string | null;
    areaText?: string | null;
    durationText?: string | null;
    savingThrow?: string | null;
    target?: string | null;
    materialDesc?: string | null;
    focusDesc?: string | null;
    divineFocusDesc?: string | null;
    summary?: string | null;
    description?: string | null;
    source?: string | null;
}

/** Cuerpo de POST/PUT /api/magic/spells (SpellRequest). */
export interface SpellPayload {
    schoolCode: string;
    subschoolId?: number | null;
    spellResistance: boolean;
    componentsV: boolean;
    componentsS: boolean;
    componentsM: boolean;
    componentsF: boolean;
    componentsDf: boolean;
    classLevels: Record<string, number>;
    translations: Translations<SpellText>;
}

export interface SpellClass {
    id?: number;
    name: string;
    code: string;
}

export interface SpellClassLevelId {
    spellId?: number;
    ClassId: number;
}

export interface SpellSchool {
    id?: number;
    name: string;
    code: string;
    subschools?: SpellSubschool[];
}

export interface SpellSubschool {
    id?: number;
    code?: string;
    name: string;
    schoolId?: number;
}




export const getSpells = async (official: boolean = false): Promise<Spell[]> => {
    const params = official ? { official: true } : {};
    const response = await http.get('/api/magic/spells', { params });
    const data = response.data;
    return Array.isArray(data) ? data : (data?.content || data?.data || []);
};

export const getSpellById = async (id: number, opts: ReadOptions = {}): Promise<Spell> => {
    const response = await http.get(`/api/magic/spells/${id}`, { params: opts.lang ? { lang: opts.lang } : undefined });
    return response.data;
};

/** Textos guardados por idioma, para el formulario de edición (dueño o ADMIN). */
export const getSpellTranslations = async (id: number): Promise<Translations<SpellText>> =>
    (await http.get<Translations<SpellText>>(`/api/magic/spells/${id}/translations`)).data;

export const getSpellClasses = async (): Promise<SpellClass[]> => {
    const response = await http.get('/api/magic/spell-classes');
    // Manejar diferentes formatos de respuesta
    const data = response.data;
    return Array.isArray(data) ? data : (data?.content || data?.data || []);
}

export const getSpellSchools = async (): Promise<SpellSchool[]> => {
    const response = await http.get('/api/magic/spell-schools');
    // Manejar diferentes formatos de respuesta
    const data = response.data;
    return Array.isArray(data) ? data : (data?.content || data?.data || []);
}
/** Cantidad máxima de resultados que muestra la búsqueda de /conjuros. */
export const SPELL_SEARCH_LIMIT = 50;

/**
 * Busca conjuros por nombre. Sin sesión devuelve solo oficiales; con sesión, oficiales y propios.
 * Trae como máximo `limit`, primero los nombres que empiezan con `q`; `total` es la cantidad de
 * coincidencias (cabecera X-Total-Count).
 */
export const searchSpells = async (q: string, limit: number = SPELL_SEARCH_LIMIT): Promise<{ items: Spell[]; total: number }> => {
    const response = await http.get<Spell[]>('/api/magic/spells', { params: { q, limit } });
    const items = response.data ?? [];
    const total = Number(response.headers["x-total-count"]);
    return { items, total: Number.isFinite(total) && total >= items.length ? total : items.length };
};

/** Todos los conjuros oficiales de una clase; el nivel está en classLevels[codigoDeClase]. */
export const getSpellsByClass = async (classId: number): Promise<Spell[]> => {
    const response = await http.get<Spell[]>(`/api/magic/spells/by-class/${classId}`);
    return response.data ?? [];
};

export const createSpell = async (spell: SpellPayload): Promise<Spell> => {
    const response = await http.post<Spell>("/api/magic/spells", spell);
    return response.data;
};

export const updateSpell = async (id: number, spell: SpellPayload): Promise<Spell> => {
    const response = await http.put<Spell>(`/api/magic/spells/${id}`, spell);
    return response.data;
};

export const deleteSpell = async (id: number): Promise<void> => {
    await http.delete(`/api/magic/spells/${id}`);
};

// ===== Homebrew Spells Functions =====

/** Conjuros caseros del usuario (resumen; la ficha completa se pide por id). */
export const listMyHomebrewSpells = async (): Promise<Spell[]> =>
    (await http.get<Spell[]>('/api/magic/spells/mine')).data ?? [];
