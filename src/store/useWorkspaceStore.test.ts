import { beforeEach, describe, expect, it } from "vitest";
import { clampRect, MIN_SIZE, useWorkspaceStore } from "./useWorkspaceStore";

const initial = useWorkspaceStore.getState();
const ws = () => useWorkspaceStore.getState();
const win = (id: string) => ws().windows.find((w) => w.id === id)!;

// WS-01..04 (Etapa 2 de la reforma)
describe("useWorkspaceStore", () => {
  beforeEach(() => {
    useWorkspaceStore.setState({ ...initial, windows: [], topZ: 0 }, true);
    localStorage.clear();
  });

  it("WS-01: abre varias ventanas, una por herramienta y contexto, y reabrir la trae adelante", () => {
    const a = ws().open("initiative");
    const b = ws().open("dice");
    const c = ws().open("initiative", 12, "La tumba");
    expect([a, b, c]).toEqual(["initiative:local", "dice:local", "initiative:12"]);
    expect(win(c).campaignName).toBe("La tumba");

    ws().minimize(a);
    expect(ws().open("initiative")).toBe(a);
    expect(ws().windows).toHaveLength(3);
    expect(win(a).minimized).toBe(false);
    expect(win(a).z).toBeGreaterThan(win(c).z);
  });

  it("WS-02: enfocar pasa adelante; minimizar y restaurar conservan la posición", () => {
    const a = ws().open("initiative");
    const b = ws().open("dice");
    ws().focus(a);
    expect(win(a).z).toBeGreaterThan(win(b).z);

    ws().setRect(b, { x: 100, y: 120, w: 500, h: 400 });
    ws().minimize(b);
    expect(win(b).minimized).toBe(true);
    ws().restore(b);
    expect(win(b)).toMatchObject({ minimized: false, x: 100, y: 120, w: 500, h: 400 });
    expect(win(b).z).toBe(ws().topZ);
    ws().close(a);
    expect(ws().windows.map((w) => w.id)).toEqual([b]);
  });

  it("WS-03: la ventana no se achica de más, no se va de la pantalla ni se mete debajo de la barra", () => {
    const vp = { width: 1000, height: 700 };
    expect(clampRect({ x: -50, y: -10, w: 100, h: 100 }, vp)).toEqual({ x: 0, y: 64, ...MIN_SIZE });
    expect(clampRect({ x: 2000, y: 2000, w: 400, h: 300 }, vp)).toEqual({ x: 600, y: 652, w: 400, h: 300 });
    expect(clampRect({ x: 0, y: 0, w: 5000, h: 5000 }, vp)).toEqual({ x: 0, y: 64, w: 1000, h: 636 });
  });

  it("WS-04: la disposición se guarda en localStorage y al cerrar sesión se van las ventanas de campañas", () => {
    ws().open("initiative");
    ws().open("initiative", 3);
    const saved = JSON.parse(localStorage.getItem("gm:ventanas") ?? "{}");
    expect(saved.state.windows).toHaveLength(2);
    ws().closeCampaignWindows();
    expect(ws().windows.map((w) => w.id)).toEqual(["initiative:local"]);
  });

  it("WS-08: al dejar una campaña se cierran solo sus ventanas", () => {
    ws().open("initiative");
    ws().open("initiative", 3);
    ws().open("dice", 3);
    ws().open("dice", 4);
    ws().closeCampaignWindows(3);
    expect(ws().windows.map((w) => w.id).sort()).toEqual(["dice:4", "initiative:local"]);
  });
});
