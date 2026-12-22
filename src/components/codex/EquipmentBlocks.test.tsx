import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import { textWithTables } from "@/lib/codex/featText";
import { itemSchemaOf } from "@/lib/items/schema";
import { ROUTES } from "@/lib/routes";
import type { BookBlock, ItemBookTable } from "@/types/codex";
import { BookBlocks } from "./BookBlocks";

/** EQ-01..05: el capítulo de equipo del libro básico (V79) y el esquema de los objetos caseros. */

const intro: BookBlock[] = [
  { type: "h", level: 1, text: "Armas" },
  { type: "h", level: 2, text: "Competencia con armas" },
  { type: "p", label: "Adamantita", text: "extraído de rocas que cayeron de los cielos." },
  {
    type: "table",
    title: "Tabla 6-9: bienes y servicios",
    columns: ["Objeto", "Coste", "Peso"],
    rows: [
      ["Bardas", "", ""],
      ["Criatura Mediana", "×2", "×1"],
      ["Remo", "2 po", "10 libras"],
      ["Pasaje", "1 pp/milla", ""],
    ],
    notes: [],
    rowGroups: [
      { row: 0, level: 0, text: "Monturas y equipo afín" },
      { row: 2, level: 1, text: "Transporte" },
    ],
    rowItems: [
      { level: 0, externalIds: [], items: [] },
      { level: 1, externalIds: ["a", "b"], items: [{ id: 7, name: "Bardas (Mediana)" }, { id: 8, name: "Bardas (Grande)" }] },
      { level: 0, externalIds: ["c"], items: [{ id: 9, name: "Remo" }] },
      { level: 0, externalIds: [], items: [] },
    ],
  },
];

const barding: ItemBookTable = {
  afterParagraph: 3,
  title: null,
  columns: ["Barda", "(40 pies)", "(50 pies)", "(60 pies)"],
  rows: [["Intermedia", "30 pies", "35 pies", "40 pies"]],
  notes: [],
  columnGroups: [{ title: "Velocidad base", from: 1, to: 3 }],
};

describe("capítulo de equipo", () => {
  it("EQ-01: títulos de dos niveles y párrafo que abre con el nombre en negrita", () => {
    renderWithIntl(<BookBlocks blocks={intro} headingLevel={2} />);
    expect(screen.getByRole("heading", { level: 2, name: "Armas" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Competencia con armas" })).toBeInTheDocument();
    expect(screen.getByText("Adamantita:").tagName).toBe("STRONG");
  });

  it("EQ-02: filas de apartado y filas enlazadas a uno o varios objetos", () => {
    renderWithIntl(<BookBlocks blocks={intro} headingLevel={2} />);
    const table = screen.getByRole("table", { name: "Tabla 6-9: bienes y servicios" });
    // Apartados: una celda que abarca todas las columnas.
    const group = within(table).getByRole("columnheader", { name: "Monturas y equipo afín" });
    expect(group).toHaveAttribute("colspan", "3");
    expect(within(table).getByRole("columnheader", { name: "Transporte" })).toBeInTheDocument();
    // Una fila con un objeto: el nombre de la fila es el enlace.
    expect(within(table).getByRole("link", { name: "Remo" })).toHaveAttribute("href", ROUTES.pf.item(9));
    // Una fila con dos objetos: un enlace por objeto, debajo del texto de la fila.
    expect(within(table).getByRole("link", { name: "Bardas (Mediana)" })).toHaveAttribute("href", ROUTES.pf.item(7));
    expect(within(table).getByRole("link", { name: "Bardas (Grande)" })).toHaveAttribute("href", ROUTES.pf.item(8));
    expect(within(table).getByRole("rowheader", { name: /Criatura Mediana/ })).toBeInTheDocument();
    // Una fila sin objetos (los servicios) queda como texto.
    expect(within(table).getByRole("rowheader", { name: "Pasaje" }).querySelector("a")).toBeNull();
  });

  it("EQ-03: columnas agrupadas en cualquier tramo (la tabla de las bardas)", () => {
    const blocks = textWithTables("Uno.\n\nDos.\n\nTres.\n\nCuatro.", [barding]);
    expect(blocks?.map((b) => b.type)).toEqual(["p", "p", "p", "p", "table"]);
    renderWithIntl(<BookBlocks blocks={blocks!} />);
    const table = screen.getByRole("table");
    const head = within(table).getAllByRole("columnheader");
    expect(head.map((c) => c.textContent)).toEqual(["Barda", "Velocidad base", "(40 pies)", "(50 pies)", "(60 pies)"]);
    expect(head[0]).toHaveAttribute("rowspan", "2");
    expect(head[1]).toHaveAttribute("colspan", "3");
  });

  it("EQ-04: una tabla en el medio del texto va después de su párrafo (el mithril)", () => {
    const blocks = textWithTables("A.\n\nB.\n\nC.", [{ ...barding, afterParagraph: 1 }]);
    expect(blocks?.map((b) => (b.type === "p" ? b.text : b.type))).toEqual(["A.", "B.", "table", "C."]);
    expect(textWithTables("Sin tablas.", null)).toBeNull();
  });

  it("EQ-05: el esquema de PF1 refleja el del backend; otra edición no tiene objetos caseros", () => {
    const pf1 = itemSchemaOf("PF1E")!;
    expect(Object.keys(pf1.categories)).toEqual(["WEAPON", "ARMOR", "SHIELD", "GEAR", "CONSUMABLE", "MAGIC", "OTHER"]);
    expect(pf1.categories.MAGIC.group).toBe("magic");
    // El anillo no se elige como ranura de un maravilloso: es su propio tipo.
    expect(pf1.slots).not.toContain("ring");
    expect(pf1.slots).not.toContain("ears");
    expect(pf1.categories.MAGIC.subtypes).toEqual(["potion", "ring", "rod", "scroll", "staff", "wand", "wondrous"]);
    expect(pf1.categories.CONSUMABLE.subtypes).not.toContain("potion");
    expect(pf1.maxCharges).toEqual({ wand: 50, staff: 10 });
    expect(pf1.limits.casterLevel).toEqual([1, 20]);
    expect(pf1.categories.WEAPON.group).toBe("weapon");
    expect(pf1.categories.SHIELD.armorTypes).toContain("towerShield");
    expect(pf1.damage.test("1d8/1d6")).toBe(true);
    expect(pf1.damage.test("1d8+2")).toBe(false);
    expect(itemSchemaOf("DND5E_2014")).toBeNull();
  });
});
