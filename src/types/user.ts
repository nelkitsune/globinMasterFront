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
}

/** Respuesta de /auth/login, /auth/register y /auth/me (UserDto del backend). */
export interface AuthUserDto {
  id: number;
  username: string;
  email: string;
  role: string;
  userCode?: string | null;
  avatarUrl?: string | null;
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
}

export const normalizeRole = (role: unknown): Role =>
  String(role ?? "").trim().toUpperCase().replace(/^ROLE_/, "") === "ADMIN" ? "ADMIN" : "USER";

export const fromAuthDto = (u: AuthUserDto): SessionUser => ({
  id: u.id,
  username: u.username,
  email: u.email,
  role: normalizeRole(u.role),
  user_code: u.userCode ?? null,
  avatar_url: u.avatarUrl ?? null,
});

export const fromProfileDto = (u: UserProfileDto): SessionUser => ({
  id: u.id,
  username: u.username,
  email: u.email,
  role: normalizeRole(u.role),
  user_code: u.user_code ?? null,
  avatar_url: u.avatar_url ?? null,
  biography: u.biography ?? null,
});
