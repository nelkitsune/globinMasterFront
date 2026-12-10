"use client";

import Image, { type ImageProps } from "next/image";
import cloudinaryLoader from "@/lib/cloudinaryLoader";

/**
 * next/image con el loader de Cloudinary explícito.
 *
 * next.config.ts también lo declara en images.loaderFile, pero Turbopack en desarrollo (al menos
 * en Windows) no lo aplica al bundle del navegador y next/image tira "missing loader prop". Con
 * el loader como prop funciona igual en desarrollo, en el build y con webpack. Es de cliente
 * porque una función no se puede pasar como prop desde un componente de servidor.
 */
export function CloudImage({ alt, ...props }: Omit<ImageProps, "loader">) {
  return <Image {...props} alt={alt} loader={cloudinaryLoader} />;
}
