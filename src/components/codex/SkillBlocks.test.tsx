import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import type { BookBlock, CodexSkill } from "@/types/codex";
import { BookBlocks } from "./BookBlocks";
import { SkillResultCard } from "./ResultCards";

/** SB-01..04: texto del libro en bloques y tarjeta de habilidad (V76). */

const blocks: BookBlock[] = [
  { type: "p", text: "Tienes habilidad en escalar superficies." },
  { type: "p", text: "Prueba: con una tirada con éxito de Trepar, puedes subir." },
  { type: "h", text: "Elegir 10 y elegir 20" },
  { type: "list", items: ["Actuación (comedia, drama)", "Oratoria (épica, oda)"] },
  {
    type: "table",
    title: "Tabla 4-1: rangos de habilidad",
    columns: ["Clase", "Rangos por nivel"],
    rows: [
      ["Bárbaro", "4 + modificador por Int"],
      ["Bardo", "6 + modificador por Int"],
    ],
    notes: ["*Estos modificadores son acumulativos."],
  },
];

const climb: CodexSkill = {
  head: {
    id: 24,
    edition: "PF1E",
    name: "Trepar",
    alternateName: "Climb",
    contentLocale: "es",
    availableLocales: ["es", "en"],
    sources: [],
  },
  code: "climb",
  ability: "STR",
  armorPenalty: true,
  trainedOnly: false,
  optional: false,
};

describe("texto del libro", () => {
  it("SB-01: párrafos con la etiqueta del libro en negrita, títulos y listas", () => {
    renderWithIntl(<BookBlocks blocks={blocks} />);
    expect(screen.getByText("Tienes habilidad en escalar superficies.")).toBeInTheDocument();
    expect(screen.getByText("Prueba:").tagName).toBe("STRONG");
    expect(screen.getByRole("heading", { level: 3, name: "Elegir 10 y elegir 20" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("SB-02: la tabla lleva su título, encabezados de columna y de fila, y sus notas", () => {
    renderWithIntl(<BookBlocks blocks={blocks} headingLevel={2} />);
    const table = screen.getByRole("table", { name: "Tabla 4-1: rangos de habilidad" });
    expect(within(table).getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["Clase", "Rangos por nivel"]);
    expect(within(table).getByRole("rowheader", { name: "Bardo" })).toBeInTheDocument();
    expect(screen.getByText("*Estos modificadores son acumulativos.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Elegir 10 y elegir 20" })).toBeInTheDocument();
  });
});

describe("tablas de las dotes (V78)", () => {
  it("SB-05: encabezado agrupado (Tabla 5-2): las primeras columnas ocupan dos filas y el grupo abarca el resto", () => {
    const leadership: BookBlock = {
      type: "table",
      title: "Tabla 5-2: Liderazgo",
      columns: ["Punt. de Liderazgo", "Nivel allegado", "1º", "2º"],
      rows: [["10", "7º", "5", "—"]],
      notes: [],
      group: { title: "Número de seguidores/nivel", from: 2 },
    };
    renderWithIntl(<BookBlocks blocks={[leadership]} />);
    const table = screen.getByRole("table", { name: "Tabla 5-2: Liderazgo" });
    const group = within(table).getByRole("columnheader", { name: "Número de seguidores/nivel" });
    expect(group).toHaveAttribute("colspan", "2");
    expect(within(table).getByRole("columnheader", { name: "Punt. de Liderazgo" })).toHaveAttribute("rowspan", "2");
    expect(within(table).getByRole("columnheader", { name: "1º" })).toBeInTheDocument();
    expect(within(table).getAllByRole("row")).toHaveLength(3);
  });

  it("SB-06: Tabla 5-1: cada fila enlaza a su dote con la sangría del libro; sin id, sin enlace", () => {
    const t51: BookBlock = {
      type: "table",
      title: "Tabla 5-1: Dotes",
      columns: ["Dote", "Prerrequisito", "Beneficio"],
      rows: [
        ["Ataque poderoso*", "Fue 13", "Cambia ataque por daño"],
        ["Hendedura*", "Ataque poderoso", "Ataque extra"],
        ["Fantasma", "—", "No está"],
      ],
      notes: ["* Dote de combate"],
      rowFeats: [
        { level: 0, externalId: "a", id: 11 },
        { level: 1, externalId: "b", id: 12 },
        { level: 0, externalId: "c", id: null },
      ],
    };
    renderWithIntl(<BookBlocks blocks={[t51]} />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
      ["Ataque poderoso*", "/biblioteca/pf1/dotes/11"],
      ["Hendedura*", "/biblioteca/pf1/dotes/12"],
    ]);
    expect(screen.getByRole("rowheader", { name: /Hendedura/ }).firstElementChild).toHaveClass("pl-4");
    expect(screen.getByRole("rowheader", { name: "Fantasma" }).querySelector("a")).toBeNull();
  });
});

describe("tarjeta", () => {
  it("SB-03: la habilidad muestra la característica abreviada y los datos de la tabla 4-3", () => {
    renderWithIntl(<SkillResultCard skill={climb} href="/biblioteca/pf1/habilidades/24" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/biblioteca/pf1/habilidades/24");
    expect(screen.getByText("Fue")).toHaveAttribute("title", "Característica clave");
    expect(screen.getByText("Fuerza · Se puede usar sin entrenar · Penalizador de armadura")).toBeInTheDocument();
  });

  it("SB-04: una opcional de Unchained no dice si se usa sin entrenar (no hay dato)", () => {
    const lore = { ...climb, code: "lore", ability: "INT", armorPenalty: false, trainedOnly: null, optional: true };
    renderWithIntl(<SkillResultCard skill={lore} href="/x" />);
    expect(screen.getByText("Inteligencia · Opcional (Pathfinder Unchained)")).toBeInTheDocument();
  });
});
