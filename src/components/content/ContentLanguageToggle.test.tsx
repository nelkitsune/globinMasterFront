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
    buttons.forEach((b) => expect(b).toBeEnabled());
    expect(buttons[0]).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/todavía no tiene/)).toBeNull();
    await userEvent.click(buttons[1]);
    expect(onChange).toHaveBeenCalledWith("en");
    await userEvent.click(buttons[0]);
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it("solo en inglés con la interfaz en español: Español deshabilitado y el aviso arriba", async () => {
    const onChange = vi.fn();
    renderWithIntl(<ContentLanguageToggle item={{ contentLocale: "en", availableLocales: ["en"] }} onChange={onChange} />);
    expect(screen.getByText("Este contenido todavía no tiene traducción al español: se muestra en inglés.")).toBeInTheDocument();
    const es = screen.getByRole("button", { name: "Español" });
    expect(es).toBeDisabled();
    expect(es).toHaveAccessibleDescription("Sin traducción al español");
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(es);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("solo en español con la interfaz en español: sin aviso, English deshabilitado", () => {
    renderWithIntl(<ContentLanguageToggle item={{ contentLocale: "es", availableLocales: ["es"] }} onChange={vi.fn()} />);
    expect(screen.queryByText(/todavía no tiene/)).toBeNull();
    expect(screen.getByRole("button", { name: "English" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Español" })).toBeEnabled();
  });

  it("en la interfaz en inglés avisa en inglés", () => {
    renderWithIntl(<ContentLanguageToggle item={{ contentLocale: "es", availableLocales: ["es"] }} onChange={vi.fn()} />, {
      locale: "en",
    });
    expect(screen.getByText(/doesn't have an English translation yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "English" })).toHaveAccessibleDescription("No English version");
  });

  it("sin información de idioma no muestra nada", () => {
    const { container } = renderWithIntl(<ContentLanguageToggle item={{}} onChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
