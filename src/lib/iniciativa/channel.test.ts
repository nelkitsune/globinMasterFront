import { afterEach, describe, expect, it } from "vitest";
import { createIniciativaStore, type Combatiente } from "@/store/useIniciativaStore";
import { bindCombatChannel, COMBAT_CHANNEL, type CombatMessage } from "./channel";

const c = (id: number): Combatiente => ({ id, nombre: `C${id}`, hp: 10, iniciativa: 0, tipo: "pj", estados: [] });
const tick = () => new Promise((r) => setTimeout(r, 20));

// CB-01..02 (Etapa 2 de la reforma). "Otra ventana" es un BroadcastChannel propio del test.
describe("canal del combate entre ventanas", () => {
  const disposers: Array<() => void> = [];
  afterEach(() => disposers.splice(0).forEach((d) => d()));

  const otherWindow = () => {
    const ch = new BroadcastChannel(COMBAT_CHANNEL);
    const received: CombatMessage[] = [];
    ch.onmessage = (e) => received.push(e.data);
    disposers.push(() => ch.close());
    return { received, post: (msg: Omit<CombatMessage, "from"> & Record<string, unknown>) => ch.postMessage({ ...msg, from: "otra" }) };
  };

  it("CB-01: publica los cambios propios y aplica los ajenos sin volver a publicarlos", async () => {
    const store = createIniciativaStore();
    const link = bindCombatChannel("local", store);
    disposers.push(link.dispose);
    const other = otherWindow();

    store.getState().agregarALista(c(1));
    await tick();
    expect(other.received).toHaveLength(1);
    expect(other.received[0]).toMatchObject({ type: "state", key: "local", data: { asalto: 1 } });

    other.post({ type: "state", key: "local", data: { lista: [c(2), c(3)], asalto: 4 } });
    await tick();
    expect(store.getState().lista.map((p) => p.id)).toEqual([2, 3]);
    expect(store.getState().asalto).toBe(4);
    expect(other.received).toHaveLength(1);

    // Otro combate (otra clave) no lo toca.
    other.post({ type: "state", key: "c:9", data: { lista: [], asalto: 1 } });
    await tick();
    expect(store.getState().lista).toHaveLength(2);
  });

  it("CB-02: responde el saludo de una ventana nueva con su estado", async () => {
    const store = createIniciativaStore();
    store.getState().setLista([c(5)]);
    const link = bindCombatChannel("local", store, { answerHello: true });
    disposers.push(link.dispose);
    const other = otherWindow();
    other.post({ type: "hello", key: "local" });
    await tick();
    expect(other.received).toEqual([expect.objectContaining({ type: "state", data: expect.objectContaining({ lista: [expect.objectContaining({ id: 5 })] }) })]);
  });
});
