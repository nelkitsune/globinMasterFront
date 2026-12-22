import { describe, expect, it } from "vitest";
import type { FeatBookTable } from "@/types/codex";
import { featFieldBlocks, paragraphsOf } from "./featText";

/** FI-02..03: tablas del libro dentro del texto de una dote (V78). */

const table = (afterParagraph: number, title: string, field: FeatBookTable["field"] = "benefit"): FeatBookTable => ({
  field,
  afterParagraph,
  title,
  columns: ["Punt.", "Nivel"],
  rows: [["10", "7º"]],
  notes: [],
});

describe("tablas dentro de una dote", () => {
  it("FI-02: cada tabla va después de su párrafo y solo en su campo", () => {
    const text = "Atraés seguidores.\n\nModificadores: varios.\n\nEl líder elige.";
    const blocks = featFieldBlocks(text, [table(0, "A"), table(1, "B"), table(1, "C"), table(0, "Otra", "special")], "benefit");
    expect(blocks?.map((b) => (b.type === "table" ? `T:${b.title}` : b.type === "p" ? b.text : b.type))).toEqual([
      "Atraés seguidores.",
      "T:A",
      "Modificadores: varios.",
      "T:B",
      "T:C",
      "El líder elige.",
    ]);
    expect(blocks?.[1]).not.toHaveProperty("field");
    expect(blocks?.[1]).not.toHaveProperty("afterParagraph");
  });

  it("FI-03: sin tablas en el campo devuelve null; un párrafo que no existe deja la tabla al final", () => {
    expect(featFieldBlocks("Texto.", null, "benefit")).toBeNull();
    expect(featFieldBlocks("Texto.", [table(0, "A", "special")], "benefit")).toBeNull();
    const blocks = featFieldBlocks("Solo uno.", [table(4, "Perdida")], "benefit");
    expect(blocks?.map((b) => b.type)).toEqual(["p", "table"]);
    expect(paragraphsOf("  a \n\n\n b\n  \n c  ")).toEqual(["a", "b", "c"]);
    expect(paragraphsOf(null)).toEqual([]);
  });
});
