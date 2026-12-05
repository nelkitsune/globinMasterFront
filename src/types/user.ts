export type Role = "USER" | "ADMIN";

/** Usuario de la sesión, tal como lo guarda el frontend. */
export interface SessionUser {
  id: number;
  username: string;
  email: string;
  role: Role;
  user_code?: string | null;
  avatar_url?: string | null;
  biography?: string | null;
  /** Idioma preferido de la interfaz, guardado en el perfil. */
  locale?: "es" | "en";
}

/** Respuesta de /auth/login, /auth/register y /auth/me (UserDto del backend). */
export interface AuthUserDto {
  id: number;
  username: string;
  email: string;
  role: string;
  userCode?: string | null;
  avatarUrl?: string | null;
  locale?: string | null;
}

/** Respuesta de /api/users/me (UserResponse del backend). */
export interface UserProfileDto {
  id: number;
  username: string;
  email: string;
  avatar_url?: string | null;
  user_code?: string | null;
  role: string;
  biography?: string | null;
  active?: boolean;
  locale?: string | null;
}

export const normalizeRole = (role: unknown): Role =>
  String(role ?? "").trim().toUpperCase().replace(/^ROLE_/, "") === "ADMIN" ? "ADMIN" : "USER";

const normalizeLocale = (locale: unknown): "es" | "en" | undefined =>
  locale === "es" || locale === "en" ? locale : undefined;

export const fromAuthDto = (u: AuthUserDto): SessionUser => ({
  id: u.id,
  username: u.username,
  email: u.email,
  role: normalizeRole(u.role),
  user_code: u.userCode ?? null,
  avatar_url: u.avatarUrl ?? null,
  locale: normalizeLocale(u.locale),
});

export const fromProfileDto = (u: UserProfileDto): SessionUser => ({
  id: u.id,
  username: u.username,
  email: u.email,
  role: normalizeRole(u.role),
  user_code: u.user_code ?? null,
  avatar_url: u.avatar_url ?? null,
  biography: u.biography ?? null,
  locale: normalizeLocale(u.locale),
});
