"use client";

import { create } from "zustand";
import { authApi, type LoginPayload, type RegisterPayload, type AuthResponse } from "@/api/authApi";
import { hasSessionHint } from "@/lib/http";
import { getErrorMessage, translateError } from "@/lib/errors";
import { fromAuthDto, normalizeRole, type SessionUser } from "@/types/user";
import { clearLocalCombat } from "@/lib/iniciativa/localCombat";
import { clearLocalRolls } from "@/lib/dice/localHistory";
import { resetCampaignCombats } from "@/lib/iniciativa/campaignCombat";
import { announceSession } from "@/lib/sessionChannel";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

interface AuthState {
  user: SessionUser | null;
  isAuthenticated: boolean;
  /** true cuando ya se sabe si hay sesión (evita redirecciones prematuras). */
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<SessionUser>;
  register: (payload: RegisterPayload) => Promise<SessionUser>;
  logout: () => Promise<void>;
  /** Otra ventana cerró la sesión: se cierra acá sin volver a llamar al backend. */
  endSessionFromOtherWindow: () => void;
  /** Otra ventana inició sesión: se vuelve a preguntar al backend quién es el usuario. */
  refreshSession: () => Promise<void>;
  clearError: () => void;
  setUser: (user: SessionUser | null) => void;
}

/** Último usuario con sesión en este navegador: las ventanas de campaña guardadas son suyas. */
export const DEVICE_OWNER_KEY = "gm:sesion:usuario";

/**
 * Si la sesión anterior terminó sin cerrarse (venció, o se borraron las cookies) y ahora entra
 * otro usuario o nadie, se borra lo que quedó del anterior: sus ventanas de campaña, su combate
 * y sus tiradas locales. Sin esto, la disposición guardada en localStorage le mostraría a otra
 * persona las ventanas (y el nombre) de campañas ajenas.
 */
export async function claimDevice(userId: number | null): Promise<void> {
  let previous: string | null = null;
  try {
    previous = localStorage.getItem(DEVICE_OWNER_KEY);
  } catch {
    return;
  }
  const current = userId === null ? null : String(userId);
  if (previous !== null && previous !== current) {
    clearLocalCombat();
    clearLocalRolls();
    resetCampaignCombats();
    // Si la disposición todavía no se leyó, se lee primero: si no, se perderían las ventanas locales.
    if (!useWorkspaceStore.persist.hasHydrated()) await useWorkspaceStore.persist.rehydrate();
    useWorkspaceStore.getState().closeCampaignWindows();
  }
  try {
    if (current === null) localStorage.removeItem(DEVICE_OWNER_KEY);
    else localStorage.setItem(DEVICE_OWNER_KEY, current);
  } catch {
    // Sin localStorage no hay disposición guardada que limpiar.
  }
}

/**
 * Sesión del usuario.
 *
 * El token vive en la cookie HttpOnly gm_session, que este código no puede leer ni guardar:
 * acá solo queda el usuario, en memoria. Al cargar la página se pide /auth/me si la cookie
 * gm_auth indica que hay sesión. El rol se toma siempre del backend.
 */
export const useAuthStore = create<AuthState>((set, get) => {
  const startSession = (response: AuthResponse): SessionUser => {
    if (!response?.user) {
      throw new Error(translateError("invalidSession"));
    }
    const user = fromAuthDto(response.user);
    void claimDevice(user.id);
    set({ user, isAuthenticated: true, hydrated: true, loading: false, error: null });
    announceSession("login");
    return user;
  };

  /** Borra lo que dependía de la sesión: combates y ventanas de campañas, y el combate y las tiradas locales. */
  const clearSession = () => {
    clearLocalCombat();
    clearLocalRolls();
    resetCampaignCombats();
    useWorkspaceStore.getState().closeCampaignWindows();
    try {
      localStorage.removeItem(DEVICE_OWNER_KEY);
    } catch {
      // Sin localStorage no hay nada guardado.
    }
    set({ user: null, isAuthenticated: false, error: null, loading: false, hydrated: true });
  };

  return {
    user: null,
    isAuthenticated: false,
    hydrated: false,
    loading: false,
    error: null,

    hydrate: async () => {
      if (typeof window === "undefined" || get().hydrated) return;
      if (!hasSessionHint()) {
        await claimDevice(null);
        set({ hydrated: true });
        return;
      }
      try {
        const user = fromAuthDto(await authApi.me());
        await claimDevice(user.id);
        set({ user, isAuthenticated: true, hydrated: true });
      } catch {
        // Sesión vencida o revocada: se sigue como visitante, sin lo que dejó el usuario anterior.
        await claimDevice(null);
        set({ user: null, isAuthenticated: false, hydrated: true });
      }
    },

    login: async (payload) => {
      set({ loading: true, error: null });
      try {
        return startSession(await authApi.login({ ...payload, email: payload.email.trim() }));
      } catch (error) {
        set({ loading: false, error: getErrorMessage(error, translateError("loginFailed")) });
        throw error;
      }
    },

    register: async (payload) => {
      set({ loading: true, error: null });
      try {
        return startSession(
          await authApi.register({ ...payload, username: payload.username.trim(), email: payload.email.trim() })
        );
      } catch (error) {
        set({ loading: false, error: getErrorMessage(error, translateError("registerFailed")) });
        throw error;
      }
    },

    logout: async () => {
      clearSession();
      announceSession("logout");
      // El backend invalida la sesión y borra las cookies. Si falla, la sesión local ya se cerró.
      await authApi.logout().catch(() => undefined);
    },

    endSessionFromOtherWindow: () => {
      if (get().isAuthenticated) clearSession();
    },

    refreshSession: async () => {
      set({ hydrated: false });
      await get().hydrate();
    },

    clearError: () => set({ error: null }),

    setUser: (user) => set({ user: user ? { ...user, role: normalizeRole(user.role) } : null }),
  };
});

/** Atajo para saber si el usuario actual es administrador. */
export const useIsAdmin = () => useAuthStore((s) => s.user?.role === "ADMIN");
