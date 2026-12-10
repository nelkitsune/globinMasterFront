import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/api/authApi", () => ({
  authApi: { login: vi.fn(), register: vi.fn(), me: vi.fn(), logout: vi.fn() },
}));

import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { authApi } from "@/api/authApi";
import { http, SESSION_EXPIRED_EVENT } from "@/lib/http";
import { SESSION_CHANNEL } from "@/lib/sessionChannel";
import { useAuthStore } from "@/store/useAuthStore";
import { useIniciativaStore } from "@/store/useIniciativaStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

const initial = useAuthStore.getState();
const user = { id: 1, username: "dm", email: "dm@x.co", role: "USER" as const, user_code: null, avatar_url: null, locale: "es" as const };
const tick = () => new Promise((r) => setTimeout(r, 20));

// SS-01..03 (Etapa 2 de la reforma)
describe("sesión compartida entre ventanas", () => {
  beforeEach(() => {
    useAuthStore.setState({ ...initial, user, isAuthenticated: true, hydrated: true }, true);
    useWorkspaceStore.setState({ windows: [], topZ: 0 });
    vi.mocked(authApi.logout).mockReset().mockResolvedValue(undefined);
  });

  it("SS-01: al cerrar sesión avisa a las otras ventanas y borra combates y ventanas de campañas", async () => {
    const other = new BroadcastChannel(SESSION_CHANNEL);
    const received: unknown[] = [];
    other.onmessage = (e) => received.push(e.data);
    useWorkspaceStore.getState().open("initiative");
    useWorkspaceStore.getState().open("initiative", 4);
    useIniciativaStore.getState().agregarALista({ id: 1, nombre: "A", hp: 1, iniciativa: 0, tipo: "pj", estados: [] });

    await useAuthStore.getState().logout();
    await tick();
    other.close();
    expect(received).toEqual([{ type: "logout" }]);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useWorkspaceStore.getState().windows.map((w) => w.id)).toEqual(["initiative:local"]);
    expect(useIniciativaStore.getState().lista).toHaveLength(0);
  });

  it("SS-02: si otra ventana cerró la sesión, esta la cierra sin volver a llamar al backend", () => {
    useAuthStore.getState().endSessionFromOtherWindow();
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, user: null, hydrated: true });
    expect(authApi.logout).not.toHaveBeenCalled();
  });

  it("SS-03: un 401 avisa aunque la cookie gm_auth ya no esté (la borró otra ventana)", async () => {
    document.cookie = "gm_auth=; max-age=0; path=/";
    const listener = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);
    const adapter = async (config: InternalAxiosRequestConfig) => {
      const response = { status: 401, statusText: "", data: {}, headers: {}, config } as AxiosResponse;
      throw new AxiosError("401", "ERR_BAD_REQUEST", config, null, response);
    };
    await expect(http.get("/api/campaigns", { adapter })).rejects.toBeTruthy();
    await expect(http.post("/auth/login", {}, { adapter })).rejects.toBeTruthy();
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
    expect(listener).toHaveBeenCalledOnce();
  });
});
