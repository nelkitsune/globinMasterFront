import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }), usePathname: () => "/campanas/3" }));

import { useAuthStore } from "@/store/useAuthStore";
import { renderWithIntl } from "@/test/render";
import ProtectedRoute from "./ProtectedRoute";

const initial = useAuthStore.getState();

// FC-05
describe("ProtectedRoute", () => {
  beforeEach(() => {
    useAuthStore.setState(initial, true);
    replace.mockClear();
  });

  it("mientras se lee la sesión muestra la carga y no redirige", () => {
    renderWithIntl(<ProtectedRoute><p>privado</p></ProtectedRoute>);
    expect(screen.getByText("Verificando tu sesión…")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sin sesión lleva al login con la ruta de vuelta", () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: false });
    renderWithIntl(<ProtectedRoute><p>privado</p></ProtectedRoute>);
    expect(replace).toHaveBeenCalledWith("/login?next=%2Fcampanas%2F3");
    expect(screen.queryByText("privado")).toBeNull();
  });

  it("FC-05b: conserva la query en la ruta de vuelta (Etapa 5)", () => {
    window.history.replaceState(null, "", "/campanas/3?pestana=personajes");
    useAuthStore.setState({ hydrated: true, isAuthenticated: false });
    renderWithIntl(<ProtectedRoute><p>privado</p></ProtectedRoute>);
    expect(replace).toHaveBeenCalledWith("/login?next=%2Fcampanas%2F3%3Fpestana%3Dpersonajes");
    window.history.replaceState(null, "", "/");
  });

  it("con sesión muestra el contenido", () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true });
    renderWithIntl(<ProtectedRoute><p>privado</p></ProtectedRoute>);
    expect(screen.getByText("privado")).toBeInTheDocument();
  });
});
