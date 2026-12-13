"use client";

import { useState, type ReactNode } from "react";
import Image, { type ImageProps } from "next/image";
import mediaLoader, { mediaBase } from "@/lib/mediaLoader";

type AppImageProps = Omit<ImageProps, "loader" | "src"> & {
  src: string;
  /** Lo que se muestra si la imagen no carga (URL vencida, servicio caído). Por defecto, nada. */
  fallback?: ReactNode;
};

/**
 * next/image con el loader de imágenes propias (src/lib/mediaLoader.ts).
 *
 * El loader va como prop: Turbopack en desarrollo (al menos en Windows) no aplica
 * images.loaderFile al bundle del navegador y next/image tira "missing loader prop". Es de
 * cliente porque una función no se puede pasar como prop desde un componente de servidor.
 */
export function AppImage({ src, alt, fallback = null, onError, ...props }: AppImageProps) {
  // Se recuerda qué src falló: si cambia la imagen, se vuelve a intentar.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return <>{fallback}</>;
  return (
    <Image
      {...props}
      src={mediaBase(src)}
      alt={alt}
      loader={mediaLoader}
      onError={(e) => {
        setFailedSrc(src);
        onError?.(e);
      }}
    />
  );
}
