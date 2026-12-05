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
  /** Aceptó los Términos y la Política de privacidad (el backend rechaza el registro sin esto). */
  acceptTerms: boolean;
}

/** El token no viene en la respuesta: el backend lo deja en la cookie HttpOnly gm_session. */
export interface AuthResponse {
  user: AuthUserDto;
}

export const authApi = {
  login: async (payload: LoginPayload): Promise<AuthResponse> =>
    (await http.post<AuthResponse>("/auth/login", payload)).data,

  register: async (payload: RegisterPayload): Promise<AuthResponse> =>
    (await http.post<AuthResponse>("/auth/register", payload)).data,

  /** Cierra la sesión en todos los dispositivos y borra las cookies. */
  logout: async (): Promise<void> => {
    await http.post("/auth/logout");
  },

  me: async (): Promise<AuthUserDto> => (await http.get<AuthUserDto>("/auth/me")).data,
};
