import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/treasuryApi", async (orig) => ({
  ...(await orig<typeof import("@/api/treasuryApi")>()),
  getTreasury: vi.fn(),
  previewMovement: vi.fn(),
  executeMovement: vi.fn(),
  listMovements: vi.fn(),
  updateTreasurySettings: vi.fn(),
}));

import { executeMovement, getTreasury, listMovements, previewMovement } from "@/api/treasuryApi";
import { renderWithIntl } from "@/test/render";
import { coins, summary, wallet } from "@/test/treasuryFixtures";
import type { Movement } from "@/types/treasury";
import { CoinDisplay } from "./CoinDisplay";
import { MovementDialog } from "./MovementDialog";
import { MovementHistory } from "./MovementHistory";
import { TheftDialog } from "./TheftDialog";
import { TreasuryPanel } from "./TreasuryPanel";

const mine = wallet({ id: 1, mine: true, canOperate: true, canEditVisibility: true, canSeeHistory: true, balance: coins({ po: 10 }) });
const other = wallet({ id: 2, characterName: "Tobías", playerUsername: "otro", balance: null });

// TF-20..25 (tesorería, Etapa C)
describe("interfaz de la tesorería", () => {
  beforeEach(() => {
    vi.mocked(getTreasury).mockReset();
    vi.mocked(previewMovement).mockReset();
    vi.mocked(executeMovement).mockReset();
    vi.mocked(listMovements).mockReset().mockResolvedValue([]);
  });

  it("TF-20: muestra las monedas tal como están guardadas, sin normalizar", () => {
    renderWithIntl(<CoinDisplay coins={coins({ po: 15, pc: 1200 })} />);
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("1.200")).toBeInTheDocument();
    expect(screen.getByTitle("Piezas de cobre")).toHaveTextContent("PC");
  });

  it("TF-21: en inglés usa las abreviaturas del juego", () => {
    renderWithIntl(<CoinDisplay coins={coins({ po: 3, pp: 2 })} />, { locale: "en" });
    expect(screen.getByTitle("Gold pieces")).toHaveTextContent("gp");
    expect(screen.getByTitle("Silver pieces")).toHaveTextContent("sp");
  });

  it("TF-22: el jugador ve su saldo y el de otro como privado, sin acciones ni configuración", async () => {
    vi.mocked(getTreasury).mockResolvedValue(summary({ characterWallets: [mine, other], visibleTotal: coins({ po: 10 }) }));
    renderWithIntl(<TreasuryPanel campaignId={7} />);
    expect(await screen.findByRole("heading", { name: "Brena" })).toBeInTheDocument();
    expect(screen.getByText("Saldo privado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar un ingreso en Brena" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tobías/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nuevo fondo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /Transferencias entre jugadores/ })).not.toBeInTheDocument();
  });

  it("TF-23: el director ve la configuración y puede crear fondos; archivada, solo lectura", async () => {
    vi.mocked(getTreasury).mockResolvedValueOnce(summary({ viewerIsDm: true, characterWallets: [mine] }));
    const { unmount } = renderWithIntl(<TreasuryPanel campaignId={7} />);
    expect(await screen.findByRole("button", { name: "Nuevo fondo" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Transferencias entre jugadores/ })).not.toBeChecked();
    unmount();

    vi.mocked(getTreasury).mockResolvedValueOnce(summary({ viewerIsDm: true, readOnly: true, characterWallets: [{ ...mine, canOperate: false }] }));
    renderWithIntl(<TreasuryPanel campaignId={7} />);
    expect(await screen.findByText(/la tesorería es de solo lectura/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nuevo fondo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Registrar un ingreso/ })).not.toBeInTheDocument();
  });

  it("TF-24: confirma solo con la vista previa del servidor y reintenta con la misma clave", async () => {
    const user = userEvent.setup();
    vi.mocked(previewMovement).mockResolvedValue({
      type: "DEPOSIT", requested: coins({ po: 175, pp: 5 }), received: null, exchangeTo: null,
      wallets: [{ walletId: 1, label: "Brena", before: coins({ po: 10 }), after: coins({ po: 185, pp: 5 }), delta: coins({ po: 175, pp: 5 }) }],
      noticed: null,
    });
    vi.mocked(executeMovement)
      .mockRejectedValueOnce(new Error("red caída"))
      .mockResolvedValueOnce({ movement: { id: 1 } as Movement, replayed: true });
    const onDone = vi.fn();
    renderWithIntl(<MovementDialog campaignId={7} summary={summary({ characterWallets: [mine] })} wallet={mine} initialMode="DEPOSIT" onClose={() => {}} onDone={onDone} />);

    const confirm = screen.getByRole("button", { name: "Confirmar" });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText(/PO/), "175,5");
    const preview = await screen.findByText("Brena");
    expect(within(preview.closest("li")!).getByText("185")).toBeInTheDocument();
    expect(previewMovement).toHaveBeenLastCalledWith(7, { type: "DEPOSIT", targetWalletId: 1, coins: { po: "175,5" } });
    await waitFor(() => expect(confirm).toBeEnabled());

    await user.click(confirm);
    expect(await screen.findByText("red caída")).toBeInTheDocument();
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await waitFor(() => expect(onDone).toHaveBeenCalled());

    const [first, second] = vi.mocked(executeMovement).mock.calls;
    expect(first[2]).toMatch(/^[\w-]{8,64}$/);
    expect(second[2]).toBe(first[2]);
  });

  it("TF-25: si la vista previa falla (fondos insuficientes) no deja confirmar", async () => {
    const user = userEvent.setup();
    vi.mocked(previewMovement).mockRejectedValue(new Error("No alcanza el dinero"));
    renderWithIntl(<MovementDialog campaignId={7} summary={summary({ characterWallets: [mine] })} wallet={mine} initialMode="WITHDRAWAL" onClose={() => {}} onDone={() => {}} />);
    await user.type(screen.getByLabelText(/PO/), "500");
    expect(await screen.findByText("No alcanza el dinero")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar" })).toBeDisabled();
    expect(executeMovement).not.toHaveBeenCalled();
  });
});

// TF-26..28 (tesorería, robos)
describe("robos del director", () => {
  const victim = wallet({ id: 1, canOperate: true, balance: coins({ po: 10 }) });
  const npc = wallet({ id: 5, npc: true, characterName: "Prestamista", playerUsername: null, canOperate: true });
  const dmSummary = summary({ viewerIsDm: true, characterWallets: [victim, npc] });
  const preview = (noticed: boolean | null) => ({
    type: "THEFT" as const, requested: coins({ po: 3 }), received: null, exchangeTo: null, noticed,
    wallets: [{ walletId: 1, label: "Brena", before: coins({ po: 10 }), after: coins({ po: 7 }), delta: coins({ po: -3 }) }],
  });

  beforeEach(() => {
    vi.mocked(previewMovement).mockReset();
    vi.mocked(executeMovement).mockReset().mockResolvedValue({ movement: { id: 9 } as Movement, replayed: false });
    vi.mocked(listMovements).mockReset();
  });

  it("TF-26: sin tirada roba en secreto hacia el PNJ elegido", async () => {
    const user = userEvent.setup();
    vi.mocked(previewMovement).mockResolvedValue(preview(false));
    const onDone = vi.fn();
    renderWithIntl(<TheftDialog campaignId={7} summary={dmSummary} wallet={victim} onClose={() => {}} onDone={onDone} />);
    expect(screen.getByLabelText("A dónde va")).toHaveDisplayValue("Prestamista");
    await user.type(screen.getByLabelText(/PO/), "3");
    expect(await screen.findByText("Sin tirada: el jugador no se entera.")).toBeInTheDocument();
    const steal = screen.getByRole("button", { name: "Robar (oculto)" });
    await waitFor(() => expect(steal).toBeEnabled());
    await user.click(steal);
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(vi.mocked(executeMovement).mock.calls[0][1]).toEqual({
      type: "THEFT", sourceWalletId: 1, targetWalletId: 5, coins: { po: "3" }, description: undefined, perception: undefined,
    });
  });

  it("TF-27: si el jugador se percata, el director concreta o frustra (y frustrar no registra nada)", async () => {
    const user = userEvent.setup();
    vi.mocked(previewMovement).mockResolvedValue(preview(true));
    const onClose = vi.fn();
    renderWithIntl(<TheftDialog campaignId={7} summary={dmSummary} wallet={victim} onClose={onClose} onDone={() => {}} />);
    await user.type(screen.getByLabelText(/PO/), "3");
    await user.click(screen.getByRole("checkbox", { name: /Tirar Percepción/ }));
    await user.type(screen.getByLabelText("CD del ladrón"), "15");
    await user.type(screen.getByLabelText("Resultado del jugador"), "17");
    expect(await screen.findByText("Se da cuenta (17 ≥ 15).")).toBeInTheDocument();
    expect(previewMovement).toHaveBeenLastCalledWith(7, expect.objectContaining({ perception: { dc: 15, result: 17 } }));
    expect(screen.getByRole("button", { name: "Concretar robo (lo va a ver)" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Frustrar robo" }));
    expect(onClose).toHaveBeenCalled();
    expect(executeMovement).not.toHaveBeenCalled();
  });

  it("TF-28: el historial marca el robo oculto y ofrece revelarlo solo al director", async () => {
    const theft = {
      id: 12, type: "THEFT", createdAt: "2026-12-10T20:00:00Z", description: null, amountCp: 300, requested: coins({ po: 3 }),
      exchangeFrom: null, exchangeTo: null, actorUsername: "director", actorIsMe: true,
      source: { walletId: 1, kind: "CHARACTER", label: "Brena", hidden: false }, target: null,
      correctsMovementId: null, correctedByMovementId: null, entries: [], canCorrect: true,
      concealed: true, revealedAt: null, theft: { dc: 15, perception: 12, noticed: false },
    } as Movement;
    vi.mocked(listMovements).mockResolvedValue([theft]);
    renderWithIntl(<MovementHistory campaignId={7} summary={dmSummary} refreshKey={0} onChanged={() => {}} />);
    expect(await screen.findByText("Oculto al jugador")).toBeInTheDocument();
    expect(screen.getByText("CD 15 · Percepción 12 · no se dio cuenta")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revelar" })).toBeInTheDocument();
  });
});

// TF-36 (tesorería, Etapa D)
describe("historial en tiempo real", () => {
  const mov = (id: number) =>
    ({
      id, type: "DEPOSIT", createdAt: "2026-12-10T20:00:00Z", description: `Movimiento ${id}`, amountCp: 100, requested: coins({ po: 1 }),
      exchangeFrom: null, exchangeTo: null, actorUsername: "director", actorIsMe: false,
      source: null, target: { walletId: 1, kind: "CHARACTER", label: "Brena", hidden: false },
      correctsMovementId: null, correctedByMovementId: null, entries: [], canCorrect: false,
      concealed: false, revealedAt: null, theft: null,
    }) as Movement;
  const range = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => mov(from - i));

  it("TF-36: un evento recarga la primera página sin perder lo cargado con \"Ver más\"", async () => {
    const user = userEvent.setup();
    vi.mocked(listMovements).mockReset()
      .mockResolvedValueOnce(range(40, 21)) // primera página
      .mockResolvedValueOnce(range(20, 5)) // "Ver más"
      .mockResolvedValueOnce(range(42, 23)); // después del evento: dos nuevos
    const s = summary({ characterWallets: [wallet({ id: 1 })] });
    const { rerender } = renderWithIntl(<MovementHistory campaignId={7} summary={s} refreshKey={0} liveKey={0} onChanged={() => {}} />);
    await screen.findByText("Movimiento 40");
    await user.click(screen.getByRole("button", { name: "Ver más" }));
    await screen.findByText("Movimiento 5");
    rerender(<MovementHistory campaignId={7} summary={s} refreshKey={0} liveKey={1} onChanged={() => {}} />);
    await screen.findByText("Movimiento 42");
    expect(screen.getByText("Movimiento 21")).toBeInTheDocument();
    expect(screen.getByText("Movimiento 5")).toBeInTheDocument();
    expect(screen.getAllByText(/^Movimiento \d+$/)).toHaveLength(38); // del 42 al 5, sin repetidos
  });
});
