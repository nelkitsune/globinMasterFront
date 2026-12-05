import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithIntl } from "@/test/render";
import { ConfirmDialog, Field, Input } from "@/components/ui";

// FC-01
describe("Field", () => {
  it("asocia la etiqueta y el error al control", () => {
    renderWithIntl(
      <Field label="Email" error="Email inválido" required>
        {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} />}
      </Field>
    );
    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Email inválido");
  });

  it("sin error muestra la ayuda", () => {
    renderWithIntl(
      <Field label="Nombre" hint="Entre 3 y 50 caracteres">
        {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} invalid={invalid} />}
      </Field>
    );
    const input = screen.getByLabelText("Nombre");
    expect(input).not.toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Entre 3 y 50 caracteres");
  });
});

// FC-02
describe("ConfirmDialog", () => {
  it("confirma, cancela y cierra con Escape", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    renderWithIntl(
      <ConfirmDialog open title="¿Borrar campaña?" confirmLabel="Borrar" onConfirm={onConfirm} onCancel={onCancel} />
    );
    const dialog = screen.getByRole("dialog", { name: "¿Borrar campaña?" });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Borrar" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await user.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("mientras carga no se cierra con Escape", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderWithIntl(<ConfirmDialog open loading title="T" confirmLabel="OK" onConfirm={vi.fn()} onCancel={onCancel} />);
    await user.keyboard("{Escape}");
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("abierto deja inerte el resto de la página, salvo los avisos, y lo restaura al cerrar", () => {
    const toasts = document.createElement("div");
    toasts.setAttribute("data-modal-keep", "");
    document.body.appendChild(toasts);
    const props = { title: "T", confirmLabel: "OK", onConfirm: vi.fn(), onCancel: vi.fn() };
    const { container, rerender } = renderWithIntl(<ConfirmDialog open {...props} />);
    expect(container).toHaveAttribute("inert");
    expect(toasts).not.toHaveAttribute("inert");
    expect(screen.getByRole("dialog").closest("[inert]")).toBeNull();
    rerender(<ConfirmDialog open={false} {...props} />);
    expect(container).not.toHaveAttribute("inert");
    toasts.remove();
  });

  it("cerrado no renderiza nada", () => {
    renderWithIntl(<ConfirmDialog open={false} title="T" confirmLabel="OK" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
