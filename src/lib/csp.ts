/**
 * Content-Security-Policy del front.
 *
 * Los scripts solo corren si llevan el nonce de la petición ('strict-dynamic' deja que esos
 * scripts carguen los chunks de Next). No hay scripts de terceros ni inline propios.
 * Los estilos admiten 'unsafe-inline' por los atributos style de React y de next/font; un
 * estilo inyectado no puede ejecutar código.
 * Las imágenes vienen del propio sitio, de Cloudinary (avatares y portadas) y de blob: (la vista
 * previa antes de subir una portada). Las peticiones solo van al mismo origen: el backend se
 * alcanza por el proxy de Next.
 */
export function buildCsp(nonce: string, dev = false): string {
  const scriptSrc = [`'self'`, `'nonce-${nonce}'`, `'strict-dynamic'`];
  // React en desarrollo usa eval para reconstruir las pilas de llamadas.
  if (dev) scriptSrc.push(`'unsafe-eval'`);

  const directives: Record<string, string[]> = {
    "default-src": [`'self'`],
    "script-src": scriptSrc,
    "style-src": [`'self'`, `'unsafe-inline'`],
    "img-src": [`'self'`, "data:", "blob:", "https://res.cloudinary.com"],
    "font-src": [`'self'`],
    "connect-src": dev ? [`'self'`, "ws:"] : [`'self'`],
    "object-src": [`'none'`],
    "base-uri": [`'self'`],
    "form-action": [`'self'`],
    "frame-ancestors": [`'none'`],
  };
  // Sin upgrade-insecure-requests: rompería el build de producción servido por http en local
  // (E2E). En producción el pasaje a https lo resuelven HSTS y el proxy.
  return Object.entries(directives)
    .map(([k, v]) => `${k} ${v.join(" ")}`)
    .join("; ");
}

/** Nonce aleatorio de 128 bits en base64. */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}
