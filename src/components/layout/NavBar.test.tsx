import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let pathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/api/profileApi", () => ({ updatePreferences: vi.fn(() => Promise.resolve()) }));

import { useAuthStore } from "@/store/useAuthStore";
import { renderWithIntl } from "@/test/render";
import NavBar from "./NavBar";

const initial = useAuthStore.getState();
const user = { id: 1, username: "goblin", email: "g@b.co", role: "USER" as const, user_code: null, avatar_url: null, locale: "es" as const };

const desktopNav = () => screen.getAllByRole("navigation", { name: "Principal" })[0];

// NV-01..05 (Etapa 1 de la reforma)
describe("NavBar", () => {
  beforeEach(() => {
    useAuthStore.setState(initial, true);
    pathname = "/";
  });

  it("NV-01: sin sesión no muestra Mis campañas ni Contenido casero", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: false, user: null });
    renderWithIntl(<NavBar />);
    const nav = desktopNav();
    expect(within(nav).getByRole("link", { name: "Inicio" })).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: "Mis campañas" })).toBeNull();
    await userEvent.click(within(nav).getByRole("button", { name: /Biblioteca/ }));
    expect(within(nav).getByRole("link", { name: "Conjuros" })).toHaveAttribute("href", "/biblioteca/pathfinder/conjuros");
    expect(within(nav).queryByRole("link", { name: "Contenido casero" })).toBeNull();
  });

  it("NV-02: con sesión, Mis campañas va segundo y la biblioteca suma el contenido casero", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
    renderWithIntl(<NavBar />);
    const nav = desktopNav();
    const links = within(nav).getAllByRole("link").map((l) => l.textContent);
    expect(links.slice(0, 2)).toEqual(["Inicio", "Mis campañas"]);
    await userEvent.click(within(nav).getByRole("button", { name: /Biblioteca/ }));
    expect(within(nav).getByRole("link", { name: "Contenido casero" })).toHaveAttribute("href", "/biblioteca/contenido-casero");
  });

  it("NV-03: el desplegable se abre y se cierra con Escape, devolviendo el foco", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: false, user: null });
    renderWithIntl(<NavBar />);
    const button = within(desktopNav()).getByRole("button", { name: /Herramientas/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Gestor de iniciativa" })).toHaveAttribute("href", "/herramientas/iniciativa");
    // Etapa 5: las tiradas ya existen, sin el aviso de "Pronto".
    const dice = screen.getByRole("link", { name: "Gestor de tiradas" });
    expect(dice).toHaveAttribute("href", "/herramientas/tiradas");
    expect(dice).not.toHaveTextContent(/Pronto/);
    await userEvent.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("NV-04: el grupo queda marcado cuando la ruta es de uno de sus links", () => {
    pathname = "/biblioteca/pathfinder/dotes/12";
    useAuthStore.setState({ hydrated: true, isAuthenticated: false, user: null });
    renderWithIntl(<NavBar />);
    const library = within(desktopNav()).getByRole("button", { name: /Biblioteca/ });
    const tools = within(desktopNav()).getByRole("button", { name: /Herramientas/ });
    expect(library.className).toContain("text-moss-800");
    expect(tools.className).not.toContain("text-moss-800");
  });

  it("NV-05: el menú móvil lista las secciones con la misma organización", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
    renderWithIntl(<NavBar />);
    await userEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
    const mobile = document.getElementById("menu-movil")!;
    expect(within(mobile).getByRole("link", { name: "Mis campañas" })).toHaveAttribute("href", "/campanas");
    expect(within(mobile).getByRole("heading", { name: "Herramientas" })).toBeInTheDocument();
    expect(within(mobile).getByRole("heading", { name: "Biblioteca" })).toBeInTheDocument();
    expect(within(mobile).getByRole("link", { name: "Reglas" })).toHaveAttribute("href", "/biblioteca/pathfinder/reglas");
  });
});
