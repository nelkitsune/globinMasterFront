import { http } from "@/lib/http";
import { RuleCreateRequest, RuleResponse } from "@/types/rules";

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

export const getRule = async (id: number): Promise<RuleResponse> => {
    const response = await http.get<RuleResponse>(`${RULES_API}/${id}`);
    return response.data;
};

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
