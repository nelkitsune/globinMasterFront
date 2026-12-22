import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import type { OptionGroup } from "@/types/codex";
import { ClassOptions, ClassTraits, FamiliarTables, LoremasterSecrets } from "./ClassDetails";

/** CD-01..04: ficha completa de la clase (rasgos en orden, opciones agrupadas, familiares, secretos). */

const href = (id: number) => `/a/${id}`;

describe("ficha completa de la clase", () => {
  it("CD-01: los rasgos van en el orden recibido, con su tipo, su nivel y el distintivo si no están traducidos", () => {
    renderWithIntl(
      <ClassTraits
        abilityHref={href}
        traits={[
          { id: 2, name: "Wizard Spells", level: 1, abilityType: null, description: "Spells.", contentLocale: "en" },
          { id: 1, name: "Vínculo arcano", level: 1, abilityType: "SU", description: "Un familiar u objeto.", contentLocale: "es" },
        ]}
      />,
    );
    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings.map((h) => within(h).getByRole("link").textContent)).toEqual(["Wizard Spells", "Vínculo arcano"]);
    expect(within(headings[0]).getByText("Solo en inglés")).toBeInTheDocument();
    expect(within(headings[1]).getByText("(Sb)")).toBeInTheDocument();
    expect(within(headings[1]).queryByText("Solo en inglés")).toBeNull();
    expect(screen.getByText("Un familiar u objeto.")).toBeInTheDocument();
  });

  it("CD-02: las familias van bajo su sección con la aptitud principal; las etiquetas y el resto, aparte", () => {
    const groups: OptionGroup[] = [
      { section: "SCHOOL", code: "EVOCATION_SCHOOL", name: "Escuela de evocación", header: { id: 10, name: "Escuela de evocación" },
        items: [{ id: 11, name: "Proyectil de fuerza" }] },
      { section: "TAG", code: "SCHOOL_POWER", name: "Poder de escuela", header: null, items: [{ id: 12, name: "Metacarga" }] },
      { section: "OTHER", code: null, name: null, header: null, items: [{ id: 13, name: "Suelta" }] },
    ];
    renderWithIntl(<ClassOptions groups={groups} abilityHref={href} />);
    expect(screen.getByRole("heading", { name: "Escuelas arcanas" })).toBeInTheDocument();
    expect(screen.getByText("Escuela de evocación", { selector: "summary" }).textContent).toBe("Escuela de evocación (2)");
    expect(screen.getByRole("link", { name: "Proyectil de fuerza" })).toHaveAttribute("href", "/a/11");
    expect(screen.getByText("Poder de escuela", { exact: false, selector: "summary" })).toBeInTheDocument();
    expect(screen.getByText("Otras aptitudes", { exact: false, selector: "summary" })).toBeInTheDocument();
  });

  it("CD-03: los familiares, como las dos tablas del libro, con la nota del cuervo", () => {
    renderWithIntl(
      <FamiliarTables
        tables={{
          FAMILIARS: [["Cuervo*", "El amo obtiene un bonificador +3 a las pruebas de Tasación"]],
          FAMILIARS_NOTE: [["*Un familiar cuervo puede hablar un idioma."]],
          FAMILIAR_ABILITIES: [["1º-2º", "+1", "6", "Alerta"]],
        }}
      />,
    );
    const [list, abilities] = screen.getAllByRole("table");
    expect(within(list).getByRole("rowheader", { name: "Cuervo*" })).toBeInTheDocument();
    expect(within(abilities).getByRole("columnheader", { name: "Bonificador a la armadura natural" })).toBeInTheDocument();
    expect(within(abilities).getByRole("cell", { name: "Alerta" })).toBeInTheDocument();
    expect(screen.getByText("*Un familiar cuervo puede hablar un idioma.")).toBeInTheDocument();
  });

  it("CD-04: los secretos del maestro del saber, con su nivel, su efecto y la nota", () => {
    renderWithIntl(
      <LoremasterSecrets
        tables={{
          LOREMASTER_SECRETS: [["2", "Salud secreta", "Dote adicional Dureza"]],
          LOREMASTER_SECRETS_NOTE: [["* Como si lo adquiriese gracias a una puntuación de característica elevada."]],
        }}
      />,
    );
    const table = screen.getByRole("table", { name: "Secretos del maestro del saber" });
    expect(within(table).getByRole("rowheader", { name: "Salud secreta" })).toBeInTheDocument();
    expect(within(table).getByRole("cell", { name: "Dote adicional Dureza" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Nivel + modif. de Int" })).toBeInTheDocument();
    expect(screen.getByText(/puntuación de característica elevada/)).toBeInTheDocument();
  });
});
