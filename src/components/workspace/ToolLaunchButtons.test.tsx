import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/render";
import { ROUTES } from "@/lib/routes";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { ToolLaunchButtons, panelShift } from "./ToolLaunchButtons";
import { openToolWindow } from "./openToolWindow";

vi.mock("./openToolWindow", () => ({ openToolWindow: vi.fn(() => true) }));

/** TL-01..05 (revisión de UX, Etapa 1): «Abrir» y el desplegable «Abrir en…». */

const initial = useWorkspaceStore.getState();

describe("ToolLaunchButtons", () => {
  afterEach(() => {
    useWorkspaceStore.setState({ ...initial, windows: [], topZ: 0 }, true);
    vi.mocked(openToolWindow).mockReset().mockReturnValue(true);
  });

  it("TL-01: «Abrir» lleva a la página y «Abrir en…» empieza cerrado", () => {
    renderWithIntl(<ToolLaunchButtons tool="dice" campaignId={5} campaignName="Mesa" />);
    const group = screen.getByRole("group", { name: "Abrir Gestor de tiradas · Mesa" });
    expect(group).toBeInTheDocument();
    const open = screen.getByRole("link", { name: /^Abrir/ });
    expect(open).toHaveAttribute("href", ROUTES.tools.page("dice", 5));
    const more = screen.getByRole("button", { name: "Abrir en…" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /Ventana flotante/ })).not.toBeInTheDocument();
  });

  it("TL-02: el desplegable muestra las dos ventanas con su ayuda; la flotante se abre y lo cierra", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ToolLaunchButtons tool="initiative" />);
    await user.click(screen.getByRole("button", { name: "Abrir en…" }));
    expect(screen.getByRole("button", { name: "Abrir en…" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Sobre la página que estás usando.")).toBeInTheDocument();
    expect(screen.getByText("Para tenerla en otro monitor.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Ventana flotante/ }));
    expect(useWorkspaceStore.getState().windows).toHaveLength(1);
    expect(useWorkspaceStore.getState().windows[0].tool).toBe("initiative");
    expect(screen.queryByRole("button", { name: /Ventana flotante/ })).not.toBeInTheDocument();
  });

  it("TL-03: Escape cierra el desplegable y devuelve el foco", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ToolLaunchButtons tool="dice" />);
    const more = screen.getByRole("button", { name: "Abrir en…" });
    await user.click(more);
    await user.keyboard("{Escape}");
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(more).toHaveFocus();
  });

  it("TL-04: sin «Abrir» en la página de la herramienta; ventana bloqueada da el aviso con enlace", async () => {
    vi.mocked(openToolWindow).mockReturnValue(false);
    const user = userEvent.setup();
    renderWithIntl(<ToolLaunchButtons tool="crafting" hidePageLink />);
    expect(screen.queryByRole("link", { name: /^Abrir/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Abrir en…" }));
    await user.click(screen.getByRole("button", { name: /Otra ventana/ }));
    expect(openToolWindow).toHaveBeenCalledWith("crafting", null);
    expect(screen.getByText(/El navegador bloqueó la ventana nueva/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /en una pestaña nueva/ })).toHaveAttribute("href", ROUTES.window("crafting", null));
  });

  it("TL-05: el panel se corre para no salirse de la pantalla", () => {
    expect(panelShift(100, 288, 1366)).toBe(0);           // entra: no se mueve
    expect(panelShift(1200, 288, 1366)).toBe(-130);       // a la derecha: se corre hasta el margen
    expect(panelShift(120, 288, 390)).toBe(-26);          // celular: lo justo para entrar
    expect(panelShift(20, 400, 390)).toBe(-12);           // más ancho que la pantalla: nunca pasa del margen izquierdo
  });
});
