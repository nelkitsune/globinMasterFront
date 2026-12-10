import { create, createStore, type StateCreator, type StoreApi } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type TipoCombatiente = "pj" | "npc-enemigo" | "npc-aliado" | "npc-neutral";

export interface Combatiente {
  id: number;
  nombre: string;
  hp: number;
  /** Puntos de golpe máximos (se toman del valor inicial si no se indican). */
  hpMax?: number;
  /** Modificador de iniciativa. */
  iniciativa: number;
  /** Resultado de la última tirada (d20 + modificador). */
  iniciativaResultado?: number;
  tipo: TipoCombatiente;
  estados: string | string[];
  actualmenteTurno?: boolean;
  /** Fuera de combate (muerto o inconsciente): se salta al avanzar turnos. */
  derribado?: boolean;
  /** Personaje de la campaña del que salió (para guardarlo vinculado). */
  characterId?: number;
}

/** Lo que se guarda y se sincroniza entre ventanas. */
export type IniciativaData = { lista: Combatiente[]; asalto: number };

export type IniciativaState = {
  lista: Combatiente[];
  asalto: number;
  agregarALista: (personaje: Combatiente) => void;
  setLista: (lista: Combatiente[]) => void;
  eliminarDeLista: (id: number) => void;
  limpiarLista: () => void;
  lanzarIniciativa: () => void;
  avanzarTurno: () => void;
  editarVida: (id: number, nuevaVida: number) => void;
  alternarDerribado: (id: number) => void;
  moverArriba: (id: number) => void;
  moverAbajo: (id: number) => void;
  resetStore: () => void;
};

const conHpMax = (p: Combatiente): Combatiente => ({ ...p, hpMax: p.hpMax ?? p.hp });

/** Intercambia un combatiente con su vecino sin cambiar de quién es el turno. */
const mover = (lista: Combatiente[], id: number, delta: -1 | 1) => {
  const idx = lista.findIndex((p) => p.id === id);
  const destino = idx + delta;
  if (idx === -1 || destino < 0 || destino >= lista.length) return lista;
  const nueva = [...lista];
  [nueva[idx], nueva[destino]] = [nueva[destino], nueva[idx]];
  return nueva;
};

const slice: StateCreator<IniciativaState> = (set) => ({
  lista: [],
  asalto: 1,

  agregarALista: (personaje) => set((s) => ({ lista: [...s.lista, conHpMax(personaje)] })),

  setLista: (lista) => set({ lista: lista.map(conHpMax), asalto: 1 }),

  eliminarDeLista: (id) =>
    set((s) => {
      const idx = s.lista.findIndex((p) => p.id === id);
      if (idx === -1) return s;
      const teniaTurno = s.lista[idx].actualmenteTurno;
      const lista = s.lista.filter((p) => p.id !== id);
      if (teniaTurno && lista.length > 0) {
        const siguiente = idx % lista.length;
        return { lista: lista.map((p, i) => ({ ...p, actualmenteTurno: i === siguiente })) };
      }
      return { lista };
    }),

  limpiarLista: () => set({ lista: [], asalto: 1 }),

  lanzarIniciativa: () =>
    set((s) => {
      const tirada = s.lista.map((p) => ({
        ...p,
        iniciativaResultado: Math.floor(Math.random() * 20) + 1 + (p.iniciativa ?? 0),
      }));
      // Empates: gana el modificador más alto, como indica el reglamento.
      tirada.sort(
        (a, b) => (b.iniciativaResultado ?? 0) - (a.iniciativaResultado ?? 0) || (b.iniciativa ?? 0) - (a.iniciativa ?? 0)
      );
      const primero = tirada.findIndex((p) => !p.derribado);
      return { lista: tirada.map((p, i) => ({ ...p, actualmenteTurno: i === Math.max(primero, 0) })), asalto: 1 };
    }),

  avanzarTurno: () =>
    set((s) => {
      const n = s.lista.length;
      if (n === 0) return s;
      const actual = s.lista.findIndex((p) => p.actualmenteTurno);
      let siguiente = actual;
      let asalto = s.asalto;
      // Busca el próximo combatiente en pie; si todos están derribados, avanza igual.
      for (let paso = 1; paso <= n; paso++) {
        const candidato = (actual + paso) % n;
        if (!s.lista[candidato].derribado || paso === n) {
          siguiente = candidato;
          // Pasar del último al primero abre una nueva ronda.
          if (actual !== -1 && actual + paso >= n) asalto += 1;
          break;
        }
      }
      if (actual === -1) siguiente = Math.max(s.lista.findIndex((p) => !p.derribado), 0);
      return { lista: s.lista.map((p, i) => ({ ...p, actualmenteTurno: i === siguiente })), asalto };
    }),

  editarVida: (id, nuevaVida) => set((s) => ({ lista: s.lista.map((p) => (p.id === id ? { ...p, hp: nuevaVida } : p)) })),

  alternarDerribado: (id) =>
    set((s) => ({ lista: s.lista.map((p) => (p.id === id ? { ...p, derribado: !p.derribado } : p)) })),

  moverArriba: (id) => set((s) => ({ lista: mover(s.lista, id, -1) })),

  moverAbajo: (id) => set((s) => ({ lista: mover(s.lista, id, 1) })),

  resetStore: () => set({ lista: [], asalto: 1 }),
});

export type IniciativaStore = StoreApi<IniciativaState>;

/** Un combate independiente (por ejemplo, el de una campaña). */
export const createIniciativaStore = (): IniciativaStore => createStore<IniciativaState>()(slice);

export const LOCAL_COMBAT_STORAGE_KEY = "gm:iniciativa:local";

/**
 * Combate sin campaña. Se guarda en sessionStorage: sobrevive a una recarga accidental de la
 * pestaña (y la ventana que se abre desde ella arranca con una copia), pero no queda guardado en
 * el navegador ni en el backend. skipHydration: lo restaura IniciativaTool al montarse, para que
 * el HTML del servidor (lista vacía) coincida con el primer render.
 */
export const useIniciativaStore = create<IniciativaState>()(
  persist(slice, {
    name: LOCAL_COMBAT_STORAGE_KEY,
    storage: createJSONStorage(() => sessionStorage),
    partialize: (s) => ({ lista: s.lista, asalto: s.asalto }),
    skipHydration: true,
  })
);
