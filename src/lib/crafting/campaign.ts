import type { MagicCraftRequest, MundaneCraftRequest } from "@/types/crafting";
import type { ProjectStatus, ProjectSummary } from "@/types/craftingCampaign";

/**
 * Fabricación en campaña (Etapa 6): lo que el front decide solo. Los números, los permisos y el cobro los calcula
 * el servidor; acá solo se prepara el pedido y se muestra el avance.
 */

/**
 * El pedido para la campaña con el perfil del fabricante: se quitan los datos del fabricante que escribió el
 * asistente (bonificador, nivel de lanzador, dote, conjuro) para que el servidor los tome del perfil. La tirada
 * supuesta y las dotes metamágicas se conservan.
 */
export function withProfile<T extends MundaneCraftRequest | MagicCraftRequest>(req: T): T {
  const out = { ...req } as Record<string, unknown>;
  if ("type" in req) {
    const c = (req as MagicCraftRequest).crafter;
    if (c) {
      const kept: Record<string, unknown> = {};
      if (c.d20 !== undefined) kept.d20 = c.d20;
      if (c.hasMetamagic !== undefined) kept.hasMetamagic = c.hasMetamagic;
      out.crafter = kept;
    }
  } else {
    delete out.skillBonus;
    delete out.d20;
  }
  delete out.edition;
  return out as T;
}

/** Avance de 0 a 100 (entero, hacia abajo: un 99,9 % todavía no está terminado). */
export function progressPercent(p: Pick<ProjectSummary, "progressUnits" | "targetUnits">): number {
  if (p.targetUnits <= 0) return 0;
  return Math.min(100, Math.floor((p.progressUnits * 100) / p.targetUnits));
}

/** Horas trabajadas y totales de un objeto mágico (las unidades son minutos). */
export function hoursOf(p: Pick<ProjectSummary, "progressUnits" | "targetUnits" | "unit">): { done: number; total: number } | null {
  if (p.unit !== "MINUTE") return null;
  return { done: Math.floor(p.progressUnits / 60), total: Math.ceil(p.targetUnits / 60) };
}

const FINISHED: ProjectStatus[] = ["COMPLETED", "FAILED", "CURSED", "CANCELLED"];

export const isFinished = (s: ProjectStatus) => FINISHED.includes(s);

export type StatusTone = "neutral" | "brass" | "moss" | "blood";

export function statusTone(s: ProjectStatus): StatusTone {
  switch (s) {
    case "COMPLETED":
      return "moss";
    case "FAILED":
    case "CURSED":
    case "REJECTED":
      return "blood";
    case "IN_PROGRESS":
    case "PENDING_APPROVAL":
      return "brass";
    default:
      return "neutral";
  }
}

/** Lee un mapa «clave = número» de un texto con una línea por clave (para bonificadores y rangos). */
export function parseNumberMap(text: string): { map: Record<string, number>; invalid: string[] } {
  const map: Record<string, number> = {};
  const invalid: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^([a-z][a-zA-Z0-9]{0,20}(?:\.[a-zA-Z0-9]{1,30})?)\s*[=:]\s*(-?\d{1,3})$/.exec(line);
    if (!m) {
      invalid.push(line);
      continue;
    }
    map[m[1]] = Number(m[2]);
  }
  return { map, invalid };
}

export function formatNumberMap(map: Record<string, number> | null | undefined): string {
  return Object.entries(map ?? {})
    .map(([k, v]) => `${k} = ${v}`)
    .join("\n");
}
