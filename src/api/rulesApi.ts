import { http } from "@/lib/http";
import type { RuleCreateRequest, RuleResponse, RuleText } from "@/types/rules";
import type { ReadOptions, Translations } from "@/types/content";

const RULES_API = "/api/rules";

export const createRule = async (req: RuleCreateRequest): Promise<RuleResponse> => {
    const response = await http.post<RuleResponse>(RULES_API, req);
    return response.data;
};

export const listMyRules = async (): Promise<RuleResponse[]> => {
    const response = await http.get<RuleResponse[]>(`${RULES_API}/mine`);
    return response.data;
};

export const listRules = async (official: boolean = false): Promise<RuleResponse[]> => {
    const params = official ? { official: true } : {};
    const response = await http.get<RuleResponse[]>(RULES_API, { params });
    return response.data;
};

export const createOfficialRule = async (req: RuleCreateRequest): Promise<RuleResponse> => {
    const response = await http.post<RuleResponse>(`${RULES_API}/official`, req);
    return response.data;
};

export const getRule = async (id: number, opts: ReadOptions = {}): Promise<RuleResponse> => {
    const response = await http.get<RuleResponse>(`${RULES_API}/${id}`, { params: opts.lang ? { lang: opts.lang } : undefined });
    return response.data;
};

/** Textos guardados por idioma, para el formulario de edición. */
export const getRuleTranslations = async (id: number): Promise<Translations<RuleText>> =>
    (await http.get<Translations<RuleText>>(`${RULES_API}/${id}/translations`)).data;

export const updateRule = async (
    id: number,
    req: RuleCreateRequest
): Promise<RuleResponse> => {
    const response = await http.patch<RuleResponse>(
        `${RULES_API}/${id}`,
        req
    );
    return response.data;
};

export const deleteRule = async (id: number): Promise<void> => {
    await http.delete(`${RULES_API}/${id}`);
};
