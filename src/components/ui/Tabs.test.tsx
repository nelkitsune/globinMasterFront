import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Tabs, tabFades } from "./Tabs";

/** TB-01..02 (revisión de UX, Etapa 5): pestañas que no entran, sin barra y con degradés. */
describe("Tabs", () => {
  it("TB-01: tabFades marca el borde que tiene más pestañas", () => {
    expect(tabFades(0, 300, 300)).toEqual({ start: false, end: false });
    expect(tabFades(0, 600, 300)).toEqual({ start: false, end: true });
    expect(tabFades(150, 600, 300)).toEqual({ start: true, end: true });
    expect(tabFades(300, 600, 300)).toEqual({ start: true, end: false });
    // Redondeo del navegador: medio píxel no cuenta.
    expect(tabFades(299.5, 600, 300)).toEqual({ start: true, end: false });
  });

  it("TB-02: la pestaña elegida se desplaza a la vista y la lista no muestra barra", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const items = [{ id: "a", label: "Uno" }, { id: "b", label: "Dos" }] as const;
    const { rerender } = render(<Tabs items={[...items]} value="a" onChange={() => {}} label="Secciones" />);
    scroll.mockClear();
    rerender(<Tabs items={[...items]} value="b" onChange={() => {}} label="Secciones" />);
    expect(scroll).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(screen.getByRole("tablist", { name: "Secciones" }).className).toMatch(/scrollbar-none|\[scrollbar-width:none\]/);
  });
});
