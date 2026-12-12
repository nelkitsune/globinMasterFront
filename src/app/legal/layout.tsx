/**
 * Layout y loading propios de /legal, sin nada visible. Sin ellos, en el build de producción un
 * enlace con prefetch (los del pie) de un documento legal a otro, o desde el índice, no terminaba
 * de navegar: el pedido respondía 200 pero la página no cambiaba. Lo cubre LG-03.
 */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
