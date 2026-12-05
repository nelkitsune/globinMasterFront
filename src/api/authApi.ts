import { http } from "@/lib/http";
import type { AuthUserDto } from "@/types/user";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUserDto;
}

export const authApi = {
  login: async (payload: LoginPayload): Promise<AuthResponse> =>
    (await http.post<AuthResponse>("/auth/login", payload)).data,

  register: async (payload: RegisterPayload): Promise<AuthResponse> =>
    (await http.post<AuthResponse>("/auth/register", payload)).data,

  me: async (): Promise<AuthUserDto> => (await http.get<AuthUserDto>("/auth/me")).data,
};
