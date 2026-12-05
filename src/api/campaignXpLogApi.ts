import { http } from "@/lib/http";

export interface XpLogParticipant {
  participantType: "GUEST" | "USER";
  displayName: string;
  userId?: number;
}

export interface SessionXpLogResponse {
  id: number;
  campaignId: number;
  xpGained: number;
  description?: string;
  createdByUserId: number;
  createdAt: string;
  participants: XpLogParticipant[];
}

export interface CreateXpLogPayload {
  xpGained: number;
  description?: string;
  participantsText: string;
}

export interface XpLogPage {
  content: SessionXpLogResponse[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

/** Solo el dueño de la campaña puede registrar experiencia; el autor lo toma el backend de la sesión. */
export const createXpLog = async (campaignId: number, payload: CreateXpLogPayload): Promise<SessionXpLogResponse> =>
  (await http.post<SessionXpLogResponse>(`/api/campaigns/${campaignId}/xp-logs`, payload)).data;

export const listXpLogs = async (campaignId: number, page = 0, size = 10): Promise<XpLogPage> => {
  const { data } = await http.get<{ content: SessionXpLogResponse[]; totalElements: number; totalPages: number; number: number; size: number }>(
    `/api/campaigns/${campaignId}/xp-logs`,
    { params: { page, size } }
  );
  return { content: data.content, totalElements: data.totalElements, totalPages: data.totalPages, currentPage: data.number, pageSize: data.size };
};
