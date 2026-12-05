/**
 * Loader de next/image (next.config.ts → images.loaderFile).
 *
 * Las imágenes del sitio (avatares y portadas) están en Cloudinary en su tamaño original, de
 * hasta 5 MB. En lugar de pasarlas por el optimizador de Next (CPU del servidor), se le pide a
 * Cloudinary la versión del ancho justo, en el mejor formato para el navegador (f_auto: AVIF o
 * WebP) y con calidad automática. La sirve su CDN.
 *
 * Una URL que no es de Cloudinary (por ejemplo, un archivo de /public) se devuelve tal cual.
 */
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  const marker = "/image/upload/";
  const at = src.indexOf(marker);
  if (!src.startsWith("https://res.cloudinary.com/") || at < 0) return src;
  const transform = ["c_limit", `w_${width}`, quality ? `q_${quality}` : "q_auto", "f_auto"].join(",");
  return `${src.slice(0, at + marker.length)}${transform}/${src.slice(at + marker.length)}`;
}
