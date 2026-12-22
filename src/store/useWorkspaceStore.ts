import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ToolId } from "@/lib/routes";

export type Rect = { x: number; y: number; w: number; h: number };

export type FloatingWindowState = Rect & {
  /** Una ventana por herramienta y contexto: "initiative:local", "initiative:12". */
  id: string;
  tool: ToolId;
  campaignId: number | null;
  /** Nombre de la campaña para el título (solo informativo). */
  campaignName?: string;
  minimized: boolean;
  /** Orden de apilado: la de número más alto queda adelante. */
  z: number;
};

export const MIN_SIZE = { w: 320, h: 240 };
const DEFAULT_SIZE: Record<ToolId, { w: number; h: number }> = {
  initiative: { w: 600, h: 640 },
  dice: { w: 440, h: 520 },
  crafting: { w: 640, h: 640 },
};
/** Alto de la barra de navegación (h-16): las ventanas quedan debajo, así no tapan sus menús. */
export const HEADER_HEIGHT = 64;
const TOP = HEADER_HEIGHT + 16;
const CASCADE = 32;

export const windowId = (tool: ToolId, campaignId?: number | null) => `${tool}:${campaignId ?? "local"}`;

const viewport = () =>
  typeof window === "undefined" ? { width: 1280, height: 800 } : { width: window.innerWidth, height: window.innerHeight };

/**
 * Mantiene la ventana dentro de la pantalla y debajo de la barra de navegación, con la barra de
 * título siempre visible y alcanzable.
 */
export function clampRect(r: Rect, vp = viewport()): Rect {
  const w = Math.max(MIN_SIZE.w, Math.min(r.w, vp.width));
  const h = Math.max(MIN_SIZE.h, Math.min(r.h, vp.height - HEADER_HEIGHT));
  const x = Math.min(Math.max(r.x, 0), Math.max(0, vp.width - w));
  const y = Math.min(Math.max(r.y, HEADER_HEIGHT), Math.max(HEADER_HEIGHT, vp.height - 48));
  return { x, y, w, h };
}

type WorkspaceState = {
  windows: FloatingWindowState[];
  topZ: number;
  open: (tool: ToolId, campaignId?: number | null, campaignName?: string) => string;
  close: (id: string) => void;
  focus: (id: string) => void;
  minimize: (id: string) => void;
  restore: (id: string) => void;
  setRect: (id: string, rect: Rect) => void;
  /**
   * Cierra las ventanas de campañas; las locales quedan. Con un id, solo las de esa campaña
   * (por ejemplo, al dejarla). Sin id, todas (al cerrar sesión o cambiar de usuario).
   */
  closeCampaignWindows: (campaignId?: number) => void;
};

/**
 * Ventanas flotantes abiertas dentro de la app. La disposición (posición, tamaño, cuáles están
 * abiertas o minimizadas) se guarda en localStorage: es de este dispositivo y de esta pantalla.
 * El contenido de cada herramienta no se guarda acá.
 */
export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      windows: [],
      topZ: 0,

      open: (tool, campaignId = null, campaignName) => {
        const id = windowId(tool, campaignId);
        const existing = get().windows.find((w) => w.id === id);
        const z = get().topZ + 1;
        if (existing) {
          set((s) => ({ topZ: z, windows: s.windows.map((w) => (w.id === id ? { ...w, minimized: false, z, campaignName: campaignName ?? w.campaignName } : w)) }));
          return id;
        }
        const vp = viewport();
        const n = get().windows.length % 6;
        const size = DEFAULT_SIZE[tool];
        const rect = clampRect({ x: vp.width - size.w - 24 - n * CASCADE, y: TOP + n * CASCADE, ...size }, vp);
        set((s) => ({ topZ: z, windows: [...s.windows, { id, tool, campaignId, campaignName, minimized: false, z, ...rect }] }));
        return id;
      },

      close: (id) => set((s) => ({ windows: s.windows.filter((w) => w.id !== id) })),

      focus: (id) => {
        const target = get().windows.find((w) => w.id === id);
        if (!target || target.z === get().topZ) return;
        const z = get().topZ + 1;
        set((s) => ({ topZ: z, windows: s.windows.map((w) => (w.id === id ? { ...w, z } : w)) }));
      },

      minimize: (id) => set((s) => ({ windows: s.windows.map((w) => (w.id === id ? { ...w, minimized: true } : w)) })),

      restore: (id) => {
        const z = get().topZ + 1;
        set((s) => ({ topZ: z, windows: s.windows.map((w) => (w.id === id ? { ...w, minimized: false, z } : w)) }));
      },

      setRect: (id, rect) =>
        set((s) => ({ windows: s.windows.map((w) => (w.id === id ? { ...w, ...clampRect(rect) } : w)) })),

      closeCampaignWindows: (campaignId) =>
        set((s) => ({
          windows: s.windows.filter((w) => w.campaignId === null || (campaignId !== undefined && w.campaignId !== campaignId)),
        })),
    }),
    {
      name: "gm:ventanas",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ windows: s.windows, topZ: s.topZ }),
      // La restaura WorkspaceLayer al montarse, para no desentonar con el HTML del servidor.
      skipHydration: true,
    }
  )
);
