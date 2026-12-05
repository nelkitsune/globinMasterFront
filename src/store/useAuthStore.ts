"use client";

import { create } from "zustand";
import { authApi, type LoginPayload, type RegisterPayload, type AuthResponse } from "@/api/authApi";
import { readStoredToken, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from "@/lib/http";
import { getErrorMessage, translateError } from "@/lib/errors";
import { fromAuthDto, normalizeRole, type SessionUser } from "@/types/user";
import { useIniciativaStore } from "@/store/useIniciativaStore";

interface AuthState {
  token: string | null;
  user: SessionUser | null;
  isAuthenticated: boolean;
  /** true cuando ya se leyó la sesión guardada (evita redirecciones prematuras). */
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  hydrate: () => void;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  setUser: (user: SessionUser | null) => void;
}

const readStoredUser = (): SessionUser | null => {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed || typeof parsed.id !== "number") return null;
    return { ...parsed, role: normalizeRole(parsed.role) };
  } catch {
    return null;
  }
};

const persist = (token: string | null, user: SessionUser | null) => {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  if (user) window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  else window.localStorage.removeItem(USER_STORAGE_KEY);
};

/**
 * Sesión del usuario. El rol se toma siempre de la respuesta del backend
 * (/auth/login, /auth/register o /auth/me); nunca se deduce del nombre o el email.
 */
export const useAuthStore = create<AuthState>((set, get) => {
  const startSession = (response: AuthResponse) => {
    if (!response?.token || !response.user) {
      throw new Error(translateError("invalidSession"));
    }
    const user = fromAuthDto(response.user);
    persist(response.token, user);
    set({ token: response.token, user, isAuthenticated: true, hydrated: true, loading: false, error: null });
  };

  return {
    token: null,
    user: null,
    isAuthenticated: false,
    hydrated: false,
    loading: false,
    error: null,

    hydrate: () => {
      if (typeof window === "undefined" || get().hydrated) return;
      const token = readStoredToken();
      const user = token ? readStoredUser() : null;

      if (!token) {
        persist(null, null);
        set({ hydrated: true });
        return;
      }

      set({ token, user, isAuthenticated: true, hydrated: true });

      // Revalida el usuario con el backend (rol actualizado, cuenta activa).
      authApi
        .me()
        .then((dto) => {
          const fresh = { ...get().user, ...fromAuthDto(dto) };
          persist(token, fresh);
          set({ user: fresh });
        })
        .catch(() => {
          // El interceptor HTTP emite SESSION_EXPIRED_EVENT ante un 401.
        });
    },

    login: async (payload) => {
      set({ loading: true, error: null });
      try {
        startSession(await authApi.login({ ...payload, email: payload.email.trim() }));
      } catch (error) {
        set({ loading: false, error: getErrorMessage(error, translateError("loginFailed")) });
        throw error;
      }
    },

    register: async (payload) => {
      set({ loading: true, error: null });
      try {
        startSession(
          await authApi.register({ ...payload, username: payload.username.trim(), email: payload.email.trim() })
        );
      } catch (error) {
        set({ loading: false, error: getErrorMessage(error, translateError("registerFailed")) });
        throw error;
      }
    },

    logout: () => {
      persist(null, null);
      useIniciativaStore.getState().resetStore();
      set({ token: null, user: null, isAuthenticated: false, error: null, loading: false });
    },

    clearError: () => set({ error: null }),

    setUser: (user) => {
      const normalized = user ? { ...user, role: normalizeRole(user.role) } : null;
      persist(get().token, normalized);
      set({ user: normalized });
    },
  };
});

/** Atajo para saber si el usuario actual es administrador. */
export const useIsAdmin = () => useAuthStore((s) => s.user?.role === "ADMIN");
