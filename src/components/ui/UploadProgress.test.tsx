import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import { UploadProgress } from "./UploadProgress";

describe("UploadProgress", () => {
  it("IF-11: no se muestra sin subida; muestra el porcentaje y, al 100 %, que se está procesando", () => {
    const { container, rerender } = renderWithIntl(<UploadProgress value={null} />);
    expect(container.firstChild).toBeNull();

    rerender(<UploadProgress value={40} />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("40");
    expect(bar.getAttribute("aria-label")).toContain("40");

    rerender(<UploadProgress value={100} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-label")).toBe("Procesando la imagen…");
  });
});
