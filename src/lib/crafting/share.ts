import type { MagicCraftRequest, MundaneCraftRequest } from "@/types/crafting";
import type { ProjectKind } from "@/types/craftingCampaign";
import type { WizardDraft, WizardKind } from "@/types/craftingStandalone";

/**
 * Compartir y exportar un cálculo de fabricación (Etapa 7).
 *
 * - **Enlace:** el pedido va en el fragmento de la URL (`#d=…`, base64url de un JSON). El fragmento no llega al
 *   servidor ni a sus registros, y no se publica nada guardado: quien abre el enlace recalcula con los endpoints
 *   públicos. No lleva el borrador del asistente (lo haría muy largo).
 * - **Archivo JSON:** el diseño completo (nombre, nota, pedido y borrador), para guardarlo o pasarlo a otra cuenta.
 */

export const SHARE_VERSION = 1;
/** Tope del fragmento: los navegadores y las apps de mensajería cortan las URL muy largas. */
export const MAX_SHARE_CHARS = 12_000;
export const MAX_IMPORT_BYTES = 128 * 1024;
export const EXPORT_FORMAT = "goblin-master/crafting-design";
export const EDITION = "PF1E";

export interface SharePayload {
  kind: ProjectKind;
  request: MundaneCraftRequest | MagicCraftRequest;
  /** Nombre del objeto o del diseño, solo para mostrar. */
  name?: string | null;
}

export interface ExportedDesign {
  name: string;
  note: string | null;
  kind: ProjectKind;
  request: MundaneCraftRequest | MagicCraftRequest;
  draft: WizardDraft | null;
}

const KINDS: ProjectKind[] = ["MUNDANE", "MAGIC"];
const WIZARDS: WizardKind[] = ["mundane", "material", "magic", "repair", "poison"];

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(data: string): string | null {
  if (!/^[A-Za-z0-9_-]*$/.test(data)) return null;
  try {
    const b64 = data.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((data.length + 3) % 4);
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** El fragmento (`d=…`) de un enlace compartido, o null si el pedido no entra en una URL razonable. */
export function encodeShare(p: SharePayload): string | null {
  const body: Record<string, unknown> = { v: SHARE_VERSION, e: EDITION, k: p.kind, r: p.request };
  if (p.name) body.n = p.name.slice(0, 200);
  const data = toBase64Url(JSON.stringify(body));
  return data.length > MAX_SHARE_CHARS ? null : `d=${data}`;
}

/** Lee el fragmento de un enlace compartido (con o sin `#`). Null si no es válido. */
export function decodeShare(hash: string): SharePayload | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const data = params.get("d");
  if (!data || data.length > MAX_SHARE_CHARS) return null;
  const text = fromBase64Url(data);
  if (text === null) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw) || raw.v !== SHARE_VERSION || raw.e !== EDITION) return null;
  if (!KINDS.includes(raw.k as ProjectKind) || !isObject(raw.r)) return null;
  return {
    kind: raw.k as ProjectKind,
    request: raw.r as unknown as MundaneCraftRequest | MagicCraftRequest,
    name: typeof raw.n === "string" ? raw.n : null,
  };
}

/** El borrador del asistente, si tiene la forma esperada (uno viejo o roto se ignora). */
export function readDraft(value: unknown): WizardDraft | null {
  if (!isObject(value) || !WIZARDS.includes(value.wizard as WizardKind) || !isObject(value.form)) return null;
  if (value.wizard === "material" && !isObject(value.mat)) return null;
  return value as unknown as WizardDraft;
}

/** El contenido del archivo JSON de un diseño. */
export function exportDesign(d: ExportedDesign): string {
  return JSON.stringify(
    { format: EXPORT_FORMAT, v: SHARE_VERSION, edition: EDITION, name: d.name, note: d.note, kind: d.kind, request: d.request, draft: d.draft },
    null,
    2,
  );
}

export type ImportResult = { ok: true; design: ExportedDesign } | { ok: false; error: "tooLarge" | "invalid" };

/** Lee un archivo exportado. No confía en nada: el servidor vuelve a validar el pedido al calcularlo o guardarlo. */
export function importDesign(text: string): ImportResult {
  if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) return { ok: false, error: "tooLarge" };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "invalid" };
  }
  if (!isObject(raw) || raw.format !== EXPORT_FORMAT || raw.v !== SHARE_VERSION || raw.edition !== EDITION) {
    return { ok: false, error: "invalid" };
  }
  if (!KINDS.includes(raw.kind as ProjectKind) || !isObject(raw.request)) return { ok: false, error: "invalid" };
  const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 200) : "";
  const note = typeof raw.note === "string" ? raw.note.slice(0, 2000) : null;
  return {
    ok: true,
    design: {
      name,
      note: note || null,
      kind: raw.kind as ProjectKind,
      request: raw.request as unknown as MundaneCraftRequest | MagicCraftRequest,
      draft: readDraft(raw.draft),
    },
  };
}

/** Nombre de archivo seguro para la descarga. */
export function exportFileName(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 60);
  return `${base || "diseno"}.fabricacion.json`;
}
