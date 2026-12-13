/**
 * Subida de imágenes a través del backend, que las guarda en el servicio de imágenes.
 * Se valida en el cliente para dar un aviso inmediato; el backend y el servicio vuelven a validar
 * (formato real, dimensiones) y sus errores llegan traducidos.
 */
import type { AxiosProgressEvent } from "axios";
import { http } from "@/lib/http";
import { translateError } from "@/lib/errors";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

/** Valor para el atributo accept de los <input type="file">. Sin SVG ni GIF. */
export const ACCEPTED_IMAGE_TYPES = ALLOWED_TYPES.join(",");

/** Lanza un Error con un mensaje para el usuario si el archivo no es válido. */
export function validateImageFile(file: File): void {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(translateError("imageTooLarge"));
  }
  const name = file.name.toLowerCase();
  if (!ALLOWED_TYPES.includes(file.type) || !ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext))) {
    throw new Error(translateError("imageType"));
  }
}

export type UploadOptions = {
  /** Porcentaje enviado (0 a 100). Al llegar a 100 falta que el servidor procese la imagen. */
  onProgress?: (percent: number) => void;
};

async function upload(url: string, file: File, options: UploadOptions): Promise<Record<string, unknown>> {
  validateImageFile(file);
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await http.post(url, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e: AxiosProgressEvent) => {
      const total = e.total ?? file.size;
      if (options.onProgress && total > 0) options.onProgress(Math.min(100, Math.round((e.loaded * 100) / total)));
    },
  });
  return data ?? {};
}

const urlFrom = (data: Record<string, unknown>, ...keys: string[]): string => {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value) return value;
  }
  throw new Error(translateError("imageMissing"));
};

/** Sube la foto de perfil del usuario logueado. */
export async function uploadMyAvatar(file: File, options: UploadOptions = {}): Promise<{ avatarUrl: string }> {
  const data = await upload("/api/users/me/avatar", file, options);
  return { avatarUrl: urlFrom(data, "avatarUrl", "avatar_url") };
}

/** Sube la portada de una campaña (solo el dueño). */
export async function uploadCampaignImage(campaignId: number, file: File, options: UploadOptions = {}): Promise<{ imageUrl: string }> {
  const data = await upload(`/api/campaigns/${campaignId}/image`, file, options);
  return { imageUrl: urlFrom(data, "imageUrl") };
}

/** Sube la imagen de un personaje (quien lo creó, su jugador o el director). */
export async function uploadCharacterImage(characterId: number, file: File, options: UploadOptions = {}): Promise<{ imageUrl: string }> {
  const data = await upload(`/api/characters/${characterId}/image`, file, options);
  return { imageUrl: urlFrom(data, "imageUrl") };
}
