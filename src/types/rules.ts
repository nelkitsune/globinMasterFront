import type { Localizable, Translations } from "./content";

/** Textos de una regla en un idioma (RuleTextDto). */
export type RuleText = {
    name: string;
    description: string;
    pages?: string | null;
    books?: string | null;
};

/** Alta o edición de una regla: los textos por idioma; alcanza con uno. */
export type RuleCreateRequest = {
    translations: Translations<RuleText>;
};

export type RuleResponse = Localizable & {
    id: number;
    name: string;
    description: string;
    pages?: string | null;
    books?: string | null;
    isCustom: boolean;
    ownerUserId?: number | null;
};
