import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AppImage } from "./AppImage";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("AppImage", () => {
  it("PF-01b: una imagen que no es propia (vista previa local) se usa tal cual", () => {
    const { container } = render(<AppImage src="blob:http://localhost/vista" alt="" width={128} height={128} unoptimized />);
    expect(container.querySelector("img")!.getAttribute("src")).toBe("blob:http://localhost/vista");
  });

  it("IF-05: una imagen propia chica pide la variante thumb, con la firma", () => {
    const { container } = render(
      <AppImage src={`/media/characters/${ID}/standard?exp=1&kid=k1&sig=x`} alt="" width={96} height={96} />,
    );
    const img = container.querySelector("img")!;
    // next/image puede devolverla absoluta: importa la ruta y la query.
    expect(img.getAttribute("src")?.endsWith(`/media/characters/${ID}/thumb?exp=1&kid=k1&sig=x`)).toBe(true);
    expect(img.getAttribute("srcset")).not.toContain("/standard");
  });

  it("IF-06: si la imagen no carga muestra el reemplazo, y vuelve a intentar con otra URL", () => {
    const { container, rerender } = render(
      <AppImage src={`/media/users/${ID}/standard`} alt="" width={32} height={32} fallback={<span>G</span>} />,
    );
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("G")).toBeTruthy();
    const other = "1f2b2406-5782-4eb2-94a7-fe2c94516d67";
    rerender(<AppImage src={`/media/users/${other}/standard`} alt="" width={32} height={32} fallback={<span>G</span>} />);
    expect(container.querySelector("img")).not.toBeNull();
  });
});
