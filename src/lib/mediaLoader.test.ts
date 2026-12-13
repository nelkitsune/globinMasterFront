import { describe, expect, it } from "vitest";
import mediaLoader, { isMediaUrl, mediaBase, variantFor } from "./mediaLoader";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const SIGNED = `/media/characters/${ID}/standard?exp=1800000000&kid=k1&sig=abcDEF_-`;

// IF-01..04: imágenes propias en el front (Etapa 3).
describe("mediaLoader", () => {
  it("IF-01: elige la variante más chica que alcanza para el ancho", () => {
    expect(variantFor(32)).toBe("thumb");
    expect(variantFor(300)).toBe("thumb");
    expect(variantFor(301)).toBe("standard");
    expect(variantFor(1200)).toBe("standard");
    expect(variantFor(1920)).toBe("large");
    expect(mediaLoader({ src: `/media/users/${ID}/standard`, width: 64 })).toBe(`/media/users/${ID}/thumb`);
    expect(mediaLoader({ src: `/media/campaigns/${ID}`, width: 3840 })).toBe(`/media/campaigns/${ID}/large`);
  });

  it("IF-02: conserva la firma de las URL privadas", () => {
    expect(mediaLoader({ src: SIGNED, width: 96 })).toBe(`/media/characters/${ID}/thumb?exp=1800000000&kid=k1&sig=abcDEF_-`);
    expect(mediaBase(SIGNED)).toBe(`/media/characters/${ID}?exp=1800000000&kid=k1&sig=abcDEF_-`);
  });

  it("IF-03: lo que no es una imagen propia queda igual (Cloudinary ya no se reescribe)", () => {
    const cloud = "https://res.cloudinary.com/demo/image/upload/v1/goblinmaster/campaigns/1/portada.jpg";
    expect(mediaLoader({ src: cloud, width: 640 })).toBe(cloud);
    expect(mediaLoader({ src: "/logo.png", width: 64 })).toBe("/logo.png");
    expect(mediaLoader({ src: "blob:http://localhost/x", width: 64 })).toBe("blob:http://localhost/x");
  });

  it("IF-04: no toma como propias rutas que no lo son", () => {
    for (const src of [
      "/media/users/no-es-uuid/standard",
      `/media/users/${ID}/original`,
      `https://otro.example/media/users/${ID}/thumb`,
      `/media/../api/${ID}`,
    ]) {
      expect(isMediaUrl(src)).toBe(false);
      expect(mediaBase(src)).toBe(src);
    }
  });
});
