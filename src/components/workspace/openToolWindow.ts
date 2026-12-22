import { ROUTES, type ToolId } from "@/lib/routes";

const POPUP_SIZE: Record<ToolId, { w: number; h: number }> = {
  initiative: { w: 640, h: 760 },
  dice: { w: 480, h: 640 },
  crafting: { w: 720, h: 820 },
};

/**
 * Abre la herramienta en una ventana independiente del navegador. Hay que llamarla directo en el
 * manejador de un clic: si no, el navegador la bloquea. El nombre fijo hace que volver a abrirla
 * reutilice la misma ventana en vez de abrir otra.
 *
 * La ventana comparte la sesión (cookie del mismo origen); en la URL solo va el id de la
 * campaña, nunca el token. Devuelve false si el navegador la bloqueó.
 */
export function openToolWindow(tool: ToolId, campaignId?: number | null): boolean {
  const { w, h } = POPUP_SIZE[tool];
  const left = Math.max(0, window.screenX + window.outerWidth - w - 40);
  const top = Math.max(0, window.screenY + 60);
  const popup = window.open(
    ROUTES.window(tool, campaignId),
    `gm-${tool}-${campaignId ?? "local"}`,
    `popup,width=${w},height=${h},left=${left},top=${top}`
  );
  if (!popup) return false;
  popup.focus();
  return true;
}
