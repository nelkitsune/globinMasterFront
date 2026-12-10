import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { CloudImage } from "./CloudImage";

// PF-01b: la imagen de Cloudinary sale redimensionada por el loader, sin depender de images.loaderFile.
describe("CloudImage", () => {
  it("PF-01b: arma la URL de Cloudinary con el ancho y f_auto", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v1/goblinmaster/campaigns/1/portada.jpg";
    const { container } = render(<CloudImage src={src} alt="" width={128} height={128} />);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("https://res.cloudinary.com/demo/image/upload/c_limit,w_256,q_auto,f_auto/v1/goblinmaster/campaigns/1/portada.jpg");
  });
});
