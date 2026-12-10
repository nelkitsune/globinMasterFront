import { createStore, type StoreApi } from "zustand";
import { deleteEncounter, getEncounter, saveEncounter, type CombatantKind, type Encounter, type EncounterCombatant } from "@/api/encounterApi";
import { getErrorMessage } from "@/lib/errors";
import { toast } from "@/components/ui/Toast";
import { createIniciativaStore, type Combatiente, type IniciativaData, type IniciativaStore, type TipoCombatiente } from "@/store/useIniciativaStore";
import { bindCombatChannel, postCombat } from "./channel";

export type CombatLoadStatus = "idle" | "loading" | "ready" | "forbidden" | "error";
export type CombatSaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

export type CombatMeta = {
  load: CombatLoadStatus;
  save: CombatSaveStatus;
  /** Versión guardada en el backend; null si la campaña no tiene combate guardado. */
  version: number | null;
  updatedAt: string | null;
  error: string | null;
};

export const SAVE_DELAY_MS = 600;

const KIND: Record<TipoCombatiente, CombatantKind> = {
  pj: "PC",
  "npc-enemigo": "NPC_ENEMY",
  "npc-aliado": "NPC_ALLY",
  "npc-neutral": "NPC_NEUTRAL",
};
const TIPO = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k])) as Record<CombatantKind, TipoCombatiente>;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.trunc(n)));

export const toCombatants = (lista: Combatiente[]): EncounterCombatant[] =>
  lista.map((c) => ({
    characterId: c.characterId ?? null,
    name: c.nombre.trim().slice(0, 120) || "?",
    kind: KIND[c.tipo] ?? "NPC_NEUTRAL",
    hp: clamp(c.hp, -100_000, 100_000),
    hpMax: c.hpMax === undefined ? null : clamp(c.hpMax, 0, 100_000),
    initiativeMod: clamp(c.iniciativa ?? 0, -100, 100),
    initiativeRoll: c.iniciativaResultado === undefined ? null : clamp(c.iniciativaResultado, -200, 200),
    currentTurn: !!c.actualmenteTurno,
    defeated: !!c.derribado,
  }));

export const fromEncounter = (e: Encounter): IniciativaData => ({
  asalto: e.round,
  lista: e.combatants.map((c, i) => ({
    // Los ids solo tienen que ser únicos en la lista: los del personaje o negativos por posición.
    id: c.characterId ?? -(i + 1),
    characterId: c.characterId ?? undefined,
    nombre: c.name,
    hp: c.hp,
    hpMax: c.hpMax ?? undefined,
    iniciativa: c.initiativeMod,
    iniciativaResultado: c.initiativeRoll ?? undefined,
    tipo: TIPO[c.kind] ?? "npc-neutral",
    estados: [],
    actualmenteTurno: c.currentTurn,
    derribado: c.defeated,
  })),
});

const statusOf = (err: unknown) => (err as { response?: { status?: number } })?.response?.status;

/**
 * Último combate de una campaña. El backend es la fuente de verdad: se carga de ahí, cada cambio
 * se guarda (con unos instantes de espera para agrupar clics seguidos) y las demás ventanas lo
 * reciben por BroadcastChannel. Si otro dispositivo lo cambió (409), se recarga el del backend.
 */
export class CampaignCombat {
  readonly store: IniciativaStore = createIniciativaStore();
  readonly meta: StoreApi<CombatMeta> = createStore<CombatMeta>()(() => ({
    load: "idle",
    save: "idle",
    version: null,
    updatedAt: null,
    error: null,
  }));
  private readonly link;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;
  private inflight: Promise<void> | null = null;
  private loading: Promise<void> | null = null;
  /** Archivada o sin permiso: no se guarda nada. */
  readOnly = false;

  constructor(readonly campaignId: number) {
    this.link = bindCombatChannel(`c:${campaignId}`, this.store, {
      onLocalChange: () => this.scheduleSave(),
      onMessage: (msg) => {
        if (msg.type === "version") this.meta.setState({ version: msg.version, save: "saved" });
        if (msg.type === "reset") {
          this.cancelPending();
          this.link.applyRemote({ lista: [], asalto: 1 });
          this.meta.setState({ version: null, updatedAt: null, save: "idle" });
        }
      },
    });
  }

  /** Carga el combate guardado. Con `force`, vuelve a pedirlo aunque ya esté cargado. */
  load(force = false): Promise<void> {
    if (this.loading) return this.loading;
    if (!force && this.meta.getState().load === "ready") return Promise.resolve();
    this.meta.setState({ load: "loading", error: null });
    this.loading = getEncounter(this.campaignId)
      .then((enc) => {
        this.cancelPending();
        this.link.applyRemote(enc ? fromEncounter(enc) : { lista: [], asalto: 1 });
        this.meta.setState({ load: "ready", save: "idle", version: enc?.version ?? null, updatedAt: enc?.updatedAt ?? null });
      })
      .catch((err) => {
        const status = statusOf(err);
        this.meta.setState({ load: status === 403 || status === 404 ? "forbidden" : "error", error: getErrorMessage(err) });
      })
      .finally(() => {
        this.loading = null;
      });
    return this.loading;
  }

  private cancelPending() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.dirty = false;
  }

  private scheduleSave() {
    if (this.readOnly || this.meta.getState().load !== "ready") return;
    this.dirty = true;
    this.meta.setState({ save: "pending" });
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), SAVE_DELAY_MS);
  }

  /** Guarda ya lo pendiente (también lo usa el guardado programado). */
  async flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.inflight) await this.inflight;
    if (!this.dirty) return;
    this.dirty = false;
    const { lista, asalto } = this.store.getState();
    this.meta.setState({ save: "saving" });
    this.inflight = saveEncounter(this.campaignId, {
      version: this.meta.getState().version,
      round: asalto,
      combatants: toCombatants(lista),
    })
      .then((saved) => {
        this.meta.setState({ version: saved.version, updatedAt: saved.updatedAt, save: this.dirty ? "pending" : "saved", error: null });
        postCombat({ type: "version", key: `c:${this.campaignId}`, version: saved.version });
      })
      .catch(async (err) => {
        if (statusOf(err) === 409) {
          // Otro dispositivo lo cambió o la campaña se archivó: manda lo que tiene el backend.
          toast.info(getErrorMessage(err));
          this.inflight = null;
          await this.load(true);
          postCombat({ type: "state", key: `c:${this.campaignId}`, data: this.dataNow() });
          postCombat({ type: "version", key: `c:${this.campaignId}`, version: this.meta.getState().version });
          return;
        }
        this.dirty = true;
        this.meta.setState({ save: "error", error: getErrorMessage(err) });
      })
      .finally(() => {
        this.inflight = null;
      });
    await this.inflight;
    if (this.dirty && this.meta.getState().save === "pending") this.scheduleSave();
  }

  private dataNow(): IniciativaData {
    const { lista, asalto } = this.store.getState();
    return { lista, asalto };
  }

  /** "Empezar de cero": borra el combate guardado en el backend y en todas las ventanas. */
  async startOver(): Promise<void> {
    this.cancelPending();
    if (this.inflight) await this.inflight;
    await deleteEncounter(this.campaignId);
    this.link.applyRemote({ lista: [], asalto: 1 });
    this.meta.setState({ version: null, updatedAt: null, save: "idle" });
    postCombat({ type: "reset", key: `c:${this.campaignId}` });
  }

  dispose() {
    this.cancelPending();
    this.link.dispose();
  }
}

const registry = new Map<number, CampaignCombat>();

/** El combate de la campaña en esta ventana (uno solo, lo comparten la página y las flotantes). */
export function getCampaignCombat(campaignId: number): CampaignCombat {
  let combat = registry.get(campaignId);
  if (!combat) {
    combat = new CampaignCombat(campaignId);
    registry.set(campaignId, combat);
  }
  return combat;
}

/** Al cerrar sesión: se olvidan los combates de campaña de esta ventana (quedan en el backend). */
export function resetCampaignCombats() {
  registry.forEach((c) => c.dispose());
  registry.clear();
}
