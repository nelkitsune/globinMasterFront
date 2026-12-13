import { afterEach, describe, expect, it, vi } from "vitest";
import { http } from "@/lib/http";
import { ACCEPTED_IMAGE_TYPES, uploadCharacterImage, uploadMyAvatar, validateImageFile } from "./imageUpload";

const png = (name = "a.png", type = "image/png", size = 10) => new File([new Uint8Array(size)], name, { type });

afterEach(() => vi.restoreAllMocks());

// IF-08..10: subida de imágenes desde el front.
describe("imageUpload", () => {
  it("IF-08: acepta solo JPEG, PNG y WebP (sin SVG ni GIF) y hasta 5 MB", () => {
    expect(ACCEPTED_IMAGE_TYPES).toBe("image/jpeg,image/png,image/webp");
    expect(() => validateImageFile(png())).not.toThrow();
    expect(() => validateImageFile(png("a.svg", "image/svg+xml"))).toThrow();
    expect(() => validateImageFile(png("a.gif", "image/gif"))).toThrow();
    expect(() => validateImageFile(png("a.png.svg", "image/png"))).toThrow();
    expect(() => validateImageFile(png("a.png", "image/png", 5 * 1024 * 1024 + 1))).toThrow();
  });

  it("IF-09: informa el progreso y devuelve la URL", async () => {
    const post = vi.spyOn(http, "post").mockImplementation(async (_url, _body, config) => {
      config?.onUploadProgress?.({ loaded: 5, total: 10, bytes: 5, lengthComputable: true });
      config?.onUploadProgress?.({ loaded: 10, total: 10, bytes: 5, lengthComputable: true });
      return { data: { imageUrl: "/media/characters/x/standard?exp=1&kid=k1&sig=s" } };
    });
    const seen: number[] = [];
    const res = await uploadCharacterImage(7, png(), { onProgress: (p) => seen.push(p) });
    expect(post).toHaveBeenCalledWith("/api/characters/7/image", expect.any(FormData), expect.anything());
    expect(seen).toEqual([50, 100]);
    expect(res.imageUrl).toContain("/media/characters/");
  });

  it("IF-10: no llama al servidor con un archivo inválido y avisa si no vuelve la URL", async () => {
    const post = vi.spyOn(http, "post").mockResolvedValue({ data: {} });
    await expect(uploadMyAvatar(png("a.svg", "image/svg+xml"))).rejects.toThrow();
    expect(post).not.toHaveBeenCalled();
    await expect(uploadMyAvatar(png())).rejects.toThrow();
    expect(post).toHaveBeenCalledTimes(1);
  });
});
