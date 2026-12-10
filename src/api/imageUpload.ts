/**
 * Subida de imágenes a través del backend (que las guarda en Cloudinary).
 * Se valida en el cliente para dar un aviso inmediato; el backend vuelve a validar.
 */
import { http } from "@/lib/http";
import { translateError } from "@/lib/errors";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

/** Valor para el atributo accept de los <input type="file">. */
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

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

const toFormData = (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  return formData;
};

/** Sube la foto de perfil del usuario logueado. */
export async function uploadMyAvatar(file: File): Promise<{ avatarUrl: string }> {
  validateImageFile(file);
  const { data } = await http.post("/api/users/me/avatar", toFormData(file), multipart);
  const avatarUrl: string | undefined = data?.avatarUrl ?? data?.avatar_url;
  if (!avatarUrl) throw new Error(translateError("imageMissing"));
  return { avatarUrl };
}

/** Sube la portada de una campaña (solo el dueño). */
export async function uploadCampaignImage(campaignId: number, file: File): Promise<{ imageUrl: string }> {
  validateImageFile(file);
  const { data } = await http.post(`/api/campaigns/${campaignId}/image`, toFormData(file), multipart);
  if (!data?.imageUrl) throw new Error(translateError("imageMissing"));
  return { imageUrl: data.imageUrl };
}

/** Sube la imagen de un personaje (quien lo creó, su jugador o el director). */
export async function uploadCharacterImage(characterId: number, file: File): Promise<{ imageUrl: string }> {
  validateImageFile(file);
  const { data } = await http.post(`/api/characters/${characterId}/image`, toFormData(file), multipart);
  if (!data?.imageUrl) throw new Error(translateError("imageMissing"));
  return { imageUrl: data.imageUrl };
}
