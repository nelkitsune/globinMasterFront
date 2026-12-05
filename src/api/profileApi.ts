import { http } from "@/lib/http";
import type { UserProfileDto } from "@/types/user";

export type UpdateMyProfilePayload = {
  username: string;
};

export async function getCurrentUserFull(): Promise<UserProfileDto> {
  return (await http.get<UserProfileDto>("/api/users/me")).data;
}

/** Preferencias del usuario: por ahora, el idioma de la interfaz. */
export async function updatePreferences(payload: { locale: "es" | "en" }): Promise<UserProfileDto> {
  return (await http.patch<UserProfileDto>("/api/users/me/preferences", payload)).data;
}

export async function updateMyProfile(payload: UpdateMyProfilePayload): Promise<UserProfileDto> {
  return (await http.patch<UserProfileDto>("/api/users/me", payload)).data;
}
