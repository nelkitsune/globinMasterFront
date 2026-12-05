import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useIniciativaStore, type Combatiente } from "./useIniciativaStore";

const c = (id: number, iniciativa: number, extra: Partial<Combatiente> = {}): Combatiente => ({
  id, nombre: `C${id}`, hp: 10, iniciativa, tipo: "pj", estados: [], ...extra,
});
const store = () => useIniciativaStore.getState();
const turno = () => store().lista.find((p) => p.actualmenteTurno)?.id;

// FU-04
describe("useIniciativaStore", () => {
  beforeEach(() => store().resetStore());
  afterEach(() => vi.restoreAllMocks());

  it("guarda hpMax al agregar", () => {
    store().agregarALista(c(1, 0, { hp: 15 }));
    expect(store().lista[0].hpMax).toBe(15);
  });

  it("ordena la tirada y desempata por modificador", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5); // d20 = 11 para todos
    store().setLista([c(1, 1), c(2, 4), c(3, 2)]);
    store().lanzarIniciativa();
    expect(store().lista.map((p) => p.id)).toEqual([2, 3, 1]);
    expect(turno()).toBe(2);

    vi.spyOn(Math, "random").mockReturnValueOnce(0.5).mockReturnValueOnce(0.45);
    store().setLista([c(1, 3), c(2, 4)]); // 11+3=14 y 10+4=14: empate
    store().lanzarIniciativa();
    expect(store().lista[0].id).toBe(2);
  });

  it("el turno inicial saltea a los derribados", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    store().setLista([c(1, 5, { derribado: true }), c(2, 1)]);
    store().lanzarIniciativa();
    expect(turno()).toBe(2);
  });

  it("avanza turnos, saltea derribados y abre una ronda nueva", () => {
    store().setLista([c(1, 0, { actualmenteTurno: true }), c(2, 0, { derribado: true }), c(3, 0)]);
    store().avanzarTurno();
    expect(turno()).toBe(3);
    expect(store().asalto).toBe(1);
    store().avanzarTurno();
    expect(turno()).toBe(1);
    expect(store().asalto).toBe(2);
  });

  it("eliminar al combatiente activo pasa el turno al siguiente", () => {
    store().setLista([c(1, 0), c(2, 0, { actualmenteTurno: true }), c(3, 0)]);
    store().eliminarDeLista(2);
    expect(turno()).toBe(3);
    store().eliminarDeLista(3);
    expect(turno()).toBe(1);
  });

  it("mover no cambia de quién es el turno y respeta los bordes", () => {
    store().setLista([c(1, 0, { actualmenteTurno: true }), c(2, 0)]);
    store().moverAbajo(1);
    expect(store().lista.map((p) => p.id)).toEqual([2, 1]);
    expect(turno()).toBe(1);
    store().moverAbajo(1);
    expect(store().lista.map((p) => p.id)).toEqual([2, 1]);
  });

  it("edita la vida y alterna derribado", () => {
    store().setLista([c(1, 0)]);
    store().editarVida(1, 3);
    store().alternarDerribado(1);
    expect(store().lista[0]).toMatchObject({ hp: 3, derribado: true });
  });
});
