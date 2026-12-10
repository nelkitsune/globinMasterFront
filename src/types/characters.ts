export type CampaignCharacterResponse = {
    id: number;
    campaignId: number;
    characterId: number;
    characterName: string;
    isNpc: boolean;
    isDeleted?: boolean;
    deletedAt?: string | null;
    userId?: number | null;
    playerUsername?: string | null;
    imageUrl?: string | null;
    race?: string | null;
    characterClass?: string | null;
    level?: number | null;
    /** Solo importa en los PNJ; a los jugadores únicamente les llegan los visibles. */
    visibleToPlayers: boolean;
};

/** Datos de la ficha comunes a todas las campañas del personaje (todos opcionales). */
export type CharacterSheetFields = {
    description?: string | null;
    race?: string | null;
    characterClass?: string | null;
    level?: number | null;
    affiliation?: string | null;
    location?: string | null;
    extraInfo?: string | null;
};

export type CharacterCreateRequest = CharacterSheetFields & {
    userId?: number | null;
    name: string;
    maxHp: number;
    baseInitiative: number;
    isNpc: boolean;
};

export type CharacterResponse = CharacterSheetFields & {
    id: number;
    userId?: number | null;
    name: string;
    maxHp: number;
    baseInitiative: number;
    isNpc: boolean;
    imageUrl?: string | null;
};

export type AttributeValueType = "TEXT" | "NUMBER" | "BOOLEAN";

export type CharacterAttribute = {
    id: number;
    name: string;
    value: string;
    valueType: AttributeValueType;
    displayOrder: number;
    /** Secreto: solo lo ve el director de la campaña. */
    dmOnly: boolean;
    /** CHARACTER: se ve en todas las campañas del personaje; CAMPAIGN: solo en esta. */
    scope: "CHARACTER" | "CAMPAIGN";
    canEdit: boolean;
};

export type AttributeRequest = {
    name: string;
    value: string;
    valueType: AttributeValueType;
    displayOrder?: number | null;
    dmOnly: boolean;
};

/** Ficha vista desde una campaña, con lo que el usuario puede ver y hacer. */
export type CharacterSheet = CharacterSheetFields & {
    id: number;
    campaignId: number;
    userId?: number | null;
    playerUsername?: string | null;
    name: string;
    isNpc: boolean;
    maxHp: number;
    baseInitiative: number;
    imageUrl?: string | null;
    updatedAt?: string | null;
    visibleToPlayers: boolean;
    viewerIsDm: boolean;
    canEdit: boolean;
    readOnly: boolean;
    attributes: CharacterAttribute[];
};

/**
 * DM_PRIVATE: solo el director · SHARED: toda la mesa · PERSONAL: solo el autor ·
 * PLAYERS: solo los jugadores · PLAYER_DM: el autor, el director y el jugador del personaje.
 */
export type NoteVisibility = "DM_PRIVATE" | "SHARED" | "PERSONAL" | "PLAYERS" | "PLAYER_DM";

export type CharacterNote = {
    id: number;
    title: string;
    content: string;
    visibility: NoteVisibility;
    authorUserId?: number | null;
    authorUsername?: string | null;
    createdAt: string;
    updatedAt: string;
    canEdit: boolean;
    canDelete: boolean;
};

export type NoteRequest = { title: string; content: string; visibility: NoteVisibility };
