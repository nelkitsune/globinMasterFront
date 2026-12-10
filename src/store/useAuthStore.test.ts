import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/api/authApi", () => ({
  authApi: { login: vi.fn(), register: vi.fn(), me: vi.fn(), logout: vi.fn() },
}));

import { authApi } from "@/api/authApi";
import { DEVICE_OWNER_KEY, useAuthStore } from "./useAuthStore";
import { useIniciativaStore } from "./useIniciativaStore";
import { useWorkspaceStore } from "./useWorkspaceStore";

const dto = { id: 7, username: "ana", email: "ana@example.com", role: "USER", userCode: "GM-1", locale: "es" };
const initial = useAuthStore.getState();
const setSessionHint = () => {
  document.cookie = "gm_auth=1; path=/";
};

// FU-03
describe("useAuthStore", () => {
  beforeEach(() => {
    useAuthStore.setState(initial, true);
    vi.mocked(authApi.login).mockReset();
    vi.mocked(authApi.me).mockReset();
    vi.mocked(authApi.logout).mockReset().mockResolvedValue(undefined);
  });

  it("login abre la sesión con el rol del backend y recorta el email", async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: { ...dto, role: "ADMIN" } } as never);
    const user = await useAuthStore.getState().login({ email: "  ana@example.com ", password: "x" });
    expect(authApi.login).toHaveBeenCalledWith({ email: "ana@example.com", password: "x" });
    expect(user.role).toBe("ADMIN");
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: true, hydrated: true });
  });

  it("no guarda la sesión en localStorage: solo el id del último usuario del dispositivo", async () => {
    localStorage.clear();
    vi.mocked(authApi.login).mockResolvedValue({ user: dto } as never);
    await useAuthStore.getState().login({ email: "a@b.co", password: "x" });
    await Promise.resolve();
    expect(Object.keys(localStorage)).toEqual([DEVICE_OWNER_KEY]);
    expect(localStorage.getItem(DEVICE_OWNER_KEY)).toBe("7");
  });

  // WS-09 (Etapa 5): la sesión venció sin cerrarse y entra otra persona en el mismo navegador.
  it("WS-09: si entra otro usuario se borran las ventanas de campaña, el combate y las tiradas del anterior", async () => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem(DEVICE_OWNER_KEY, "99");
    useWorkspaceStore.setState({ windows: [], topZ: 0 });
    useWorkspaceStore.getState().open("initiative");
    useWorkspaceStore.getState().open("dice", 12, "Campaña ajena");
    sessionStorage.setItem("gm:tiradas:local", "[1]");
    setSessionHint();
    vi.mocked(authApi.me).mockResolvedValue(dto as never);
    await useAuthStore.getState().hydrate();
    expect(useWorkspaceStore.getState().windows.map((w) => w.id)).toEqual(["initiative:local"]);
    expect(sessionStorage.getItem("gm:tiradas:local")).toBeNull();
    expect(localStorage.getItem(DEVICE_OWNER_KEY)).toBe("7");
  });

  it("WS-10: el mismo usuario que vuelve conserva sus ventanas de campaña", async () => {
    localStorage.clear();
    localStorage.setItem(DEVICE_OWNER_KEY, "7");
    useWorkspaceStore.setState({ windows: [], topZ: 0 });
    useWorkspaceStore.getState().open("dice", 12, "Mi campaña");
    setSessionHint();
    vi.mocked(authApi.me).mockResolvedValue(dto as never);
    await useAuthStore.getState().hydrate();
    expect(useWorkspaceStore.getState().windows.map((w) => w.id)).toEqual(["dice:12"]);
  });

  it("un login fallido guarda el error y no abre la sesión", async () => {
    vi.mocked(authApi.login).mockRejectedValue(new Error("Credenciales inválidas"));
    await expect(useAuthStore.getState().login({ email: "a@b.co", password: "x" })).rejects.toThrow();
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, error: "Credenciales inválidas", loading: false });
  });

  it("una respuesta sin usuario no abre la sesión", async () => {
    vi.mocked(authApi.login).mockResolvedValue({} as never);
    await expect(useAuthStore.getState().login({ email: "a@b.co", password: "x" })).rejects.toThrow();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("hydrate sin la cookie de sesión no llama al backend", async () => {
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState()).toMatchObject({ hydrated: true, isAuthenticated: false });
    expect(authApi.me).not.toHaveBeenCalled();
  });

  it("hydrate con la cookie de sesión pide /auth/me", async () => {
    setSessionHint();
    vi.mocked(authApi.me).mockResolvedValue({ ...dto, role: "ADMIN" } as never);
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState()).toMatchObject({ hydrated: true, isAuthenticated: true });
    expect(useAuthStore.getState().user?.role).toBe("ADMIN");
  });

  it("hydrate con una sesión vencida sigue como visitante", async () => {
    setSessionHint();
    vi.mocked(authApi.me).mockRejectedValue(new Error("401"));
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState()).toMatchObject({ hydrated: true, isAuthenticated: false, user: null });
  });

  it("logout cierra la sesión, avisa al backend y vacía el gestor de iniciativa", async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: dto } as never);
    await useAuthStore.getState().login({ email: "a@b.co", password: "x" });
    useIniciativaStore.getState().agregarALista({ id: 1, nombre: "X", hp: 1, iniciativa: 0, tipo: "pj", estados: [] });
    await useAuthStore.getState().logout();
    expect(authApi.logout).toHaveBeenCalledOnce();
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, user: null });
    expect(useIniciativaStore.getState().lista).toHaveLength(0);
  });

  it("logout cierra la sesión local aunque el backend falle", async () => {
    vi.mocked(authApi.logout).mockRejectedValue(new Error("red"));
    useAuthStore.setState({ isAuthenticated: true });
    await useAuthStore.getState().logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
