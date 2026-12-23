import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithIntl } from "@/test/render";
import { Field, Input } from "./Form";

/** TI-01..03 (ui): el «ⓘ» de un campo se abre y se cierra sin hover, con teclado, y no se confunde con el campo. */

function renderField() {
  return renderWithIntl(
    <>
      <Field label="Bonificador" info="El número que suma el objeto." hint="Desde 1.">
        {(p) => <Input id={p.id} aria-describedby={p.describedBy} />}
      </Field>
      <p>Afuera</p>
    </>
  );
}

describe("InfoTip", () => {
  it("TI-01: el botón se describe con la etiqueta, abre el panel y vuelve a cerrarlo", async () => {
    const user = userEvent.setup();
    renderField();
    const button = screen.getByRole("button", { name: "Más información" });
    expect(button).toHaveAccessibleDescription("Bonificador");
    expect(button).toHaveAttribute("aria-expanded", "false");
    const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(panel).not.toBeVisible();
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).toBeVisible();
    expect(panel).toHaveTextContent("El número que suma el objeto.");
    await user.click(button);
    expect(panel).not.toBeVisible();
  });

  it("TI-02: Escape cierra y devuelve el foco al botón; un clic afuera también cierra", async () => {
    const user = userEvent.setup();
    renderField();
    const button = screen.getByRole("button", { name: "Más información" });
    button.focus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
    await user.click(button);
    await user.click(screen.getByText("Afuera"));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("TI-03: la etiqueta sigue llevando al campo y el límite queda debajo", async () => {
    const user = userEvent.setup();
    renderField();
    // Buscar por la etiqueta encuentra solo el campo, no el botón.
    const input = screen.getByLabelText("Bonificador");
    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAccessibleDescription("Desde 1.");
    await user.click(screen.getByText("Bonificador"));
    expect(input).toHaveFocus();
  });
});
