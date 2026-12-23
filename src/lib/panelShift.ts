const MARGIN = 8;

/** Cuánto correr un panel desplegable (en px, relativo a su botón) para que quede dentro del ancho visible. */
export function panelShift(anchorLeft: number, panelWidth: number, viewportWidth: number): number {
  const overflow = anchorLeft + panelWidth - (viewportWidth - MARGIN);
  if (overflow <= 0) return 0;
  return -Math.min(overflow, Math.max(0, anchorLeft - MARGIN));
}
