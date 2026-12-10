import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { FloatingWindow } from "./FloatingWindow";

const initial = useWorkspaceStore.getState();
const ws = () => useWorkspaceStore.getState();

function Harness({ onPopOut = () => undefined }: { onPopOut?: () => void }) {
  const windows = useWorkspaceStore((s) => s.windows);
  return (
    <>
      {windows.map((w) => (
        <FloatingWindow key={w.id} win={w} title={w.tool === "dice" ? "Tiradas" : "Iniciativa"} icon="swords" onPopOut={onPopOut}>
          <p>Contenido {w.id}</p>
        </FloatingWindow>
      ))}
    </>
  );
}

// WS-05..07 (Etapa 2 de la reforma)
describe("FloatingWindow", () => {
  beforeEach(() => {
    useWorkspaceStore.setState({ ...initial, windows: [], topZ: 0 }, true);
  });

  it("WS-05: es un diálogo no modal con nombre; minimizar lo oculta sin desmontarlo y cerrar lo saca", () => {
    const id = ws().open("initiative");
    ws().setRect(id, { x: 50, y: 70, w: 500, h: 400 });
    const onPopOut = vi.fn();
    renderWithIntl(<Harness onPopOut={onPopOut} />);

    const dialog = screen.getByRole("dialog", { name: "Iniciativa" });
    expect(dialog).toHaveAttribute("aria-modal", "false");
    expect(dialog).toHaveStyle({ left: "50px", top: "70px", width: "500px", height: "400px" });

    fireEvent.click(screen.getByRole("button", { name: "Abrir Iniciativa en otra ventana" }));
    expect(onPopOut).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Minimizar Iniciativa" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText(`Contenido ${id}`, { selector: "p" })).toBeInTheDocument();

    act(() => ws().restore(id));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar Iniciativa" }));
    expect(ws().windows).toHaveLength(0);
  });

  it("WS-06: se mueve con las flechas y Mayús + flechas cambia el tamaño", () => {
    const id = ws().open("initiative");
    ws().setRect(id, { x: 100, y: 100, w: 500, h: 400 });
    renderWithIntl(<Harness />);
    const handle = screen.getByRole("button", { name: /^Mover Iniciativa/ });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(ws().windows[0]).toMatchObject({ x: 124, y: 124, w: 500, h: 400 });
    fireEvent.keyDown(handle, { key: "ArrowLeft", shiftKey: true });
    expect(ws().windows[0]).toMatchObject({ x: 124, w: 476 });
  });

  it("WS-07: tocar una ventana la pasa adelante", () => {
    const a = ws().open("initiative");
    const b = ws().open("dice");
    renderWithIntl(<Harness />);
    expect(ws().windows.find((w) => w.id === b)!.z).toBeGreaterThan(ws().windows.find((w) => w.id === a)!.z);
    fireEvent.pointerDown(screen.getByRole("dialog", { name: "Iniciativa" }));
    expect(ws().windows.find((w) => w.id === a)!.z).toBe(ws().topZ);
  });
});
