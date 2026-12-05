import { describe, expect, it } from "vitest";
import cloudinaryLoader from "./cloudinaryLoader";

const SRC = "https://res.cloudinary.com/demo/image/upload/v1700000000/goblinmaster/campaigns/abc.jpg";

// PF-01
describe("cloudinaryLoader", () => {
  it("pide a Cloudinary el ancho justo, en formato y calidad automáticos", () => {
    expect(cloudinaryLoader({ src: SRC, width: 640 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/c_limit,w_640,q_auto,f_auto/v1700000000/goblinmaster/campaigns/abc.jpg"
    );
  });

  it("respeta la calidad pedida", () => {
    expect(cloudinaryLoader({ src: SRC, width: 64, quality: 70 })).toContain("/upload/c_limit,w_64,q_70,f_auto/v1700000000/");
  });

  it("deja igual una URL que no es de Cloudinary", () => {
    expect(cloudinaryLoader({ src: "/logo.png", width: 64 })).toBe("/logo.png");
    expect(cloudinaryLoader({ src: "https://evil.example/image/upload/x.png", width: 64 })).toBe("https://evil.example/image/upload/x.png");
  });
});
