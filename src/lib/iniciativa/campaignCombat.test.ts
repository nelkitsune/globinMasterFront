import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/api/encounterApi", () => ({ getEncounter: vi.fn(), saveEncounter: vi.fn(), deleteEncounter: vi.fn() }));
vi.mock("@/components/ui/Toast", () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));

import { deleteEncounter, getEncounter, saveEncounter, type Encounter } from "@/api/encounterApi";
import { toast } from "@/components/ui/Toast";
import { useIniciativaStore } from "@/store/useIniciativaStore";
import { CampaignCombat, fromEncounter, SAVE_DELAY_MS, toCombatants } from "./campaignCombat";
import { clearLocalCombat, connectLocalCombat } from "./localCombat";

const encounter = (over: Partial<Encounter> = {}): Encounter => ({
  campaignId: 3,
  round: 2,
  version: 5,
  updatedAt: "2026-12-08T10:00:00Z",
  combatants: [
    { position: 0, characterId: 40, name: "Torvan", kind: "PC", hp: 12, hpMax: 20, initiativeMod: 3, initiativeRoll: 15, currentTurn: true, defeated: false },
    { position: 1, characterId: null, name: "Goblin", kind: "NPC_ENEMY", hp: -2, hpMax: 6, initiativeMod: 1, initiativeRoll: 9, currentTurn: false, defeated: true },
  ],
  ...over,
});

const conflict = () => Object.assign(new Error("409"), { response: { status: 409, data: { message: "Cambió en otro lado" } } });

// CB-03..07 (Etapa 2 de la reforma)
describe("combate de campaña", () => {
  let combat: CampaignCombat;
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(getEncounter).mockReset();
    vi.mocked(saveEncounter).mockReset();
    vi.mocked(deleteEncounter).mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => {
    combat?.dispose();
    vi.useRealTimers();
  });

  it("CB-03: convierte entre el formato del gestor y el del backend sin perder datos", () => {
    const data = fromEncounter(encounter());
    expect(data.asalto).toBe(2);
    expect(data.lista[0]).toMatchObject({ id: 40, characterId: 40, tipo: "pj", iniciativaResultado: 15, actualmenteTurno: true });
    expect(data.lista[1]).toMatchObject({ id: -2, tipo: "npc-enemigo", hp: -2, derribado: true });
    expect(toCombatants(data.lista)).toEqual(encounter().combatants.map((c) => { const { position, ...rest } = c; void position; return rest; }));
    // Valores fuera de rango se acotan a lo que acepta el backend.
    const [big] = toCombatants([{ id: 1, nombre: "x".repeat(200), hp: 10 ** 9, iniciativa: 999, tipo: "pj", estados: [] }]);
    expect(big).toMatchObject({ hp: 100_000, initiativeMod: 100, hpMax: null, initiativeRoll: null });
    expect(big.name).toHaveLength(120);
  });

  it("CB-04: carga del backend y guarda cada cambio con la versión que conoce", async () => {
    vi.mocked(getEncounter).mockResolvedValue(encounter());
    vi.mocked(saveEncounter).mockImplementation(async (_id, body) => encounter({ version: (body.version ?? -1) + 1 }));
    combat = new CampaignCombat(3);
    await combat.load();
    expect(combat.store.getState().lista).toHaveLength(2);
    expect(saveEncounter).not.toHaveBeenCalled();

    combat.store.getState().avanzarTurno();
    combat.store.getState().avanzarTurno();
    expect(combat.meta.getState().save).toBe("pending");
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS + 10);
    // Dos clics seguidos: un solo guardado. (El goblin está derribado: cada avance abre una ronda.)
    expect(saveEncounter).toHaveBeenCalledOnce();
    expect(vi.mocked(saveEncounter).mock.calls[0][1]).toMatchObject({ version: 5, round: 4 });
    expect(combat.meta.getState()).toMatchObject({ save: "saved", version: 6 });
  });

  it("CB-05: si otro dispositivo lo cambió (409), avisa y recarga el del backend", async () => {
    vi.mocked(getEncounter).mockResolvedValueOnce(encounter()).mockResolvedValueOnce(encounter({ version: 9, round: 7 }));
    vi.mocked(saveEncounter).mockRejectedValue(conflict());
    combat = new CampaignCombat(3);
    await combat.load();
    combat.store.getState().limpiarLista();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS + 10);
    await vi.waitFor(() => expect(combat.meta.getState().version).toBe(9));
    expect(toast.info).toHaveBeenCalled();
    expect(combat.store.getState().asalto).toBe(7);
    expect(combat.store.getState().lista).toHaveLength(2);
  });

  it("CB-06: empezar de cero borra el combate guardado; archivada no guarda nada", async () => {
    vi.mocked(getEncounter).mockResolvedValue(encounter());
    combat = new CampaignCombat(3);
    await combat.load();
    await combat.startOver();
    expect(deleteEncounter).toHaveBeenCalledWith(3);
    expect(combat.store.getState().lista).toHaveLength(0);
    expect(combat.meta.getState().version).toBeNull();

    combat.readOnly = true;
    combat.store.getState().agregarALista({ id: 1, nombre: "A", hp: 1, iniciativa: 0, tipo: "pj", estados: [] });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS + 10);
    expect(saveEncounter).not.toHaveBeenCalled();
  });

  it("CB-07: sin permiso (403) queda como prohibido", async () => {
    vi.mocked(getEncounter).mockRejectedValue(Object.assign(new Error("403"), { response: { status: 403 } }));
    combat = new CampaignCombat(3);
    await combat.load();
    expect(combat.meta.getState().load).toBe("forbidden");
  });
});

// CB-08
describe("combate sin campaña", () => {
  it("CB-08: se guarda en sessionStorage (sobrevive a una recarga) y se borra al cerrar sesión", async () => {
    sessionStorage.setItem(
      "gm:iniciativa:local",
      JSON.stringify({ state: { lista: [{ id: 1, nombre: "Recuperado", hp: 3, iniciativa: 0, tipo: "pj", estados: [] }], asalto: 4 }, version: 0 })
    );
    await connectLocalCombat();
    expect(useIniciativaStore.getState().lista[0].nombre).toBe("Recuperado");
    expect(useIniciativaStore.getState().asalto).toBe(4);

    useIniciativaStore.getState().avanzarTurno();
    expect(JSON.parse(sessionStorage.getItem("gm:iniciativa:local")!).state.lista[0].actualmenteTurno).toBe(true);
    expect(localStorage.getItem("gm:iniciativa:local")).toBeNull();

    clearLocalCombat();
    expect(useIniciativaStore.getState().lista).toHaveLength(0);
    expect(sessionStorage.getItem("gm:iniciativa:local")).toBeNull();
  });
});
