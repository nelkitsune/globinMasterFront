import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithIntl } from "@/test/render";
import { ContentLanguageToggle } from "./ContentLanguageToggle";

// FC-03
describe("ContentLanguageToggle", () => {
  it("con los dos idiomas muestra el selector y avisa el elegido", async () => {
    const onChange = vi.fn();
    renderWithIntl(<ContentLanguageToggle item={{ contentLocale: "es", availableLocales: ["es", "en"] }} onChange={onChange} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(buttons[1]);
    expect(onChange).toHaveBeenCalledWith("en");
    await userEvent.click(buttons[0]);
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it("con un solo idioma, el de la interfaz, no muestra nada", () => {
    const { container } = renderWithIntl(
      <ContentLanguageToggle item={{ contentLocale: "es", availableLocales: ["es"] }} onChange={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("con un solo idioma distinto al de la interfaz avisa", () => {
    renderWithIntl(<ContentLanguageToggle item={{ contentLocale: "en", availableLocales: ["en"] }} onChange={vi.fn()} />);
    expect(screen.getByText(/solo está disponible en/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
