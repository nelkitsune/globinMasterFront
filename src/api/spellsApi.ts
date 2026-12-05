import { http } from "@/lib/http";

export interface Spell {
    id?: number;
    name: string;
    originalName?: string;
    schoolCode?: string;
    schoolName?: string;
    escuela?: string; // Nombre de backend en español
    subschoolId?: number | null;
    subschoolName?: string | null;
    target?: string;
    objetivo?: string; // Nombre de backend en español
    castingTime?: string;
    tiempoIncantacion?: string; // Nombre de backend en español
    rangeText?: string;
    rango?: string; // Nombre de backend en español
    areaText?: string;
    area?: string; // Nombre de backend en español
    durationText?: string;
    duracion?: string; // Nombre de backend en español
    savingThrow?: string;
    salvacion?: string; // Nombre de backend en español
    spellResistance?: boolean;
    resistenciaConjuros?: string | boolean; // Nombre de backend en español
    componentsV?: boolean;
    componentsS?: boolean;
    componentsM?: boolean;
    componentsF?: boolean;
    componentsDf?: boolean;
    materialDesc?: string;
    focusDesc?: string;
    divineFocusDesc?: string;
    description?: string;
    descripcion?: string;
    summary?: string;
    source?: string;
    classLevels?: Record<string, number>;
    ownerUserId?: number | null;
    ownerUsername?: string | null;
    ownerUserCode?: string | null;
}

export interface SpellClass {
    id?: number;
    name: string;
    code: string;
}

export interface SpellLevel {
    spellClassLevelId?: number;
    spellClass?: SpellClass;
    level: number;
    spell?: Spell;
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
    name: string;
    schoolId?: number;
}




export const getSpells = async (official: boolean = false): Promise<Spell[]> => {
    const params = official ? { official: true } : {};
    const response = await http.get('/api/magic/spells', { params });
    const data = response.data;
    return Array.isArray(data) ? data : (data?.content || data?.data || []);
};

export const getSpellById = async (id: number): Promise<Spell> => {
    const response = await http.get(`/api/magic/spells/${id}`);
    return response.data;
};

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
/** Busca conjuros por nombre. Sin sesión devuelve solo oficiales; con sesión, oficiales y propios. */
export const searchSpells = async (q: string): Promise<Spell[]> => {
    const response = await http.get<Spell[]>('/api/magic/spells', { params: { q } });
    return response.data ?? [];
};

/** Todos los conjuros oficiales de una clase; el nivel está en classLevels[codigoDeClase]. */
export const getSpellsByClass = async (classId: number): Promise<Spell[]> => {
    const response = await http.get<Spell[]>(`/api/magic/spells/by-class/${classId}`);
    return response.data ?? [];
};

export const getBySpellClassAndLevel = async (classId: number, level: number): Promise<SpellLevel[]> => {
    const response = await http.get(`/api/magic/spells/by-class/${classId}/level/${level}`);
    return response.data;
};

export const createSpell = async (spell: Spell): Promise<Spell> => {
    const response = await http.post<Spell>("/api/magic/spells", spell);
    return response.data;
};

export const updateSpell = async (id: number, spell: Spell): Promise<Spell> => {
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
