/**
 * Loader de next/image (next.config.ts → images.loaderFile; AppImage lo pasa también como prop).
 *
 * - Imágenes propias (/media/{categoría}/{uuid}/{variante}): el servicio guarda tres tamaños en
 *   WebP y este loader elige el menor que alcanza para el ancho pedido. La query (exp, kid, sig
 *   de las URL firmadas) se conserva: la variante no entra en la firma.
 * - Cualquier otra (archivos de /public, blob: de una vista previa): tal cual.
 */

export const MEDIA_VARIANTS = [
  { name: "thumb", maxWidth: 300 },
  { name: "standard", maxWidth: 1200 },
  { name: "large", maxWidth: Number.POSITIVE_INFINITY },
] as const;

const MEDIA_RE = /^\/media\/([a-z]+)\/([0-9a-f-]{36})(?:\/(thumb|standard|large))?(\?.*)?$/;

/** true si la URL es de una imagen propia. */
export const isMediaUrl = (src: string): boolean => MEDIA_RE.test(src);

/**
 * La URL de una imagen propia sin la variante (/media/{categoría}/{uuid}[?query]). next/image
 * recibe esta y el loader agrega la variante; si no, en desarrollo avisa que el loader "no usa
 * el ancho" cada vez que la variante elegida coincide con la de la URL original.
 */
export function mediaBase(src: string): string {
  const m = MEDIA_RE.exec(src);
  return m ? `/media/${m[1]}/${m[2]}${m[4] ?? ""}` : src;
}

export function variantFor(width: number): string {
  return (MEDIA_VARIANTS.find((v) => width <= v.maxWidth) ?? MEDIA_VARIANTS[2]).name;
}

export default function mediaLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  const m = MEDIA_RE.exec(src);
  return m ? `/media/${m[1]}/${m[2]}/${variantFor(width)}${m[4] ?? ""}` : src;
}
