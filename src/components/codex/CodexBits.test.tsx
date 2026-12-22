import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import { prereqTreeOf } from "@/api/featsApi";
import type { Spell } from "@/api/spellsApi";
import { SpellStatBlock } from "@/components/spells/SpellStatBlock";
import type { CodexRule, CodexSpell } from "@/types/codex";
import { MissingValue, PrereqTree, RuleStats, SourceList } from "./CodexBits";
import { RuleResultCard } from "./ResultCards";

/** CB-01..11: piezas de las fichas del Codex (prerrequisitos, fuentes, datos de reglas y "Sin datos"). */

const rule = (over: Partial<CodexRule>): CodexRule => ({
  id: 1,
  edition: "PF1E",
  official: true,
  name: "Flamígera",
  alternateName: "Flaming",
  contentLocale: "es",
  availableLocales: ["es", "en"],
  sources: [],
  category: null,
  parentCategory: null,
  abilityBonus: null,
  abilityPriceGp: null,
  casterLevel: null,
  ...over,
});

describe("PrereqTree", () => {
  const groups = prereqTreeOf([
    { groupIndex: 1, conditions: [{ kind: "FEAT", featId: 7, featName: "Ataque poderoso" }, { kind: "FEAT", featId: 8, featName: "Hendedura" }] },
    { groupIndex: 0, conditions: [{ kind: "ABILITY_SCORE", target: "STR", intValue: 13 }] },
    { groupIndex: 2, conditions: [] },
  ] as never);

  it("CB-01: los grupos quedan en orden y los vacíos se descartan", () => {
    expect(groups.map((g) => g.length)).toEqual([1, 2]);
  });

  it("CB-02: las alternativas se muestran como 'uno de' y las dotes son enlaces", () => {
    renderWithIntl(<PrereqTree groups={groups} hrefOf={(id) => `/biblioteca/pf1/dotes/${id}`} />);
    expect(screen.getByText("Cumplí todos:")).toBeInTheDocument();
    const alt = screen.getByText("Cumplí uno de:").parentElement!;
    expect(within(alt).getByRole("link", { name: "Ataque poderoso" })).toHaveAttribute("href", "/biblioteca/pf1/dotes/7");
    expect(within(alt).getByRole("link", { name: "Hendedura" })).toBeInTheDocument();
    // La característica no está dentro del grupo de alternativas.
    expect(within(alt).queryByText(/13/)).not.toBeInTheDocument();
  });

  it("CB-03: sin alternativas no se muestra el encabezado 'Cumplí todos'", () => {
    renderWithIntl(<PrereqTree groups={[groups[0]]} hrefOf={() => "#"} />);
    expect(screen.queryByText("Cumplí todos:")).not.toBeInTheDocument();
    expect(screen.queryByText("Cumplí uno de:")).not.toBeInTheDocument();
  });
});

describe("SourceList", () => {
  it("CB-04: varias fuentes con página, sin página y con la página tal cual", () => {
    renderWithIntl(
      <SourceList
        edition="PF1E"
        sources={[
          { book: "PZO1110", title: "Core Rulebook", pages: "283" },
          { book: "PZO1115", title: "Advanced Player's Guide", pages: "116, 131" },
          { book: "PZO1117", title: "Ultimate Magic", pages: null },
        ]}
      />
    );
    expect(screen.getByText("(3 fuentes)")).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Core Rulebook (PZO1110) · pág. 283");
    expect(items[1]).toHaveTextContent("pág. 116, 131");
    expect(items[2]).toHaveTextContent("sin página");
  });

  it("CB-05: sin fuentes dice 'Sin fuente registrada'", () => {
    renderWithIntl(<SourceList sources={[]} />);
    expect(screen.getByText("Sin fuente registrada")).toBeInTheDocument();
  });
});

describe("RuleStats", () => {
  it("CB-06: bonificador, nivel de lanzador y categoría con su padre", () => {
    renderWithIntl(
      <RuleStats
        rule={rule({
          abilityBonus: 1,
          casterLevel: 10,
          category: { code: "M", name: "Cuerpo a cuerpo" },
          parentCategory: { code: "W", name: "Aptitudes de armas" },
        })}
      />
    );
    expect(screen.getByText("+1")).toBeInTheDocument();
    expect(screen.getByText("Bonificador equivalente")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Aptitudes de armas › Cuerpo a cuerpo")).toBeInTheDocument();
  });

  it("CB-07: precio fijo formateado; sin nivel de lanzador dice 'Sin datos'", () => {
    renderWithIntl(<RuleStats rule={rule({ abilityPriceGp: 14000 })} />, { locale: "en" });
    expect(screen.getByText("Price")).toBeInTheDocument();
    expect(screen.getByText("14,000 gp")).toBeInTheDocument();
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("CB-08: una regla sin datos de aptitud ni categoría no muestra el bloque", () => {
    const { container } = renderWithIntl(<RuleStats rule={rule({})} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Tarjetas de resultados", () => {
  it("CB-11: el contenido que no está en el idioma de la interfaz lleva el distintivo EN", () => {
    renderWithIntl(<RuleResultCard rule={rule({ name: "Haunt", alternateName: null, contentLocale: "en", availableLocales: ["en"] })} href="/r/1" />);
    expect(screen.getByText("EN")).toBeInTheDocument();
    expect(screen.getByText("Solo en inglés")).toHaveClass("sr-only");
    expect(screen.getByRole("heading", { name: "Haunt" })).toHaveAttribute("lang", "en");
  });

  it("CB-11: el bilingüe en el idioma de la interfaz no lo lleva", () => {
    renderWithIntl(<RuleResultCard rule={rule({})} href="/r/1" />);
    expect(screen.queryByText("EN")).toBeNull();
  });
});

describe("Ficha de conjuro", () => {
  const spell = {
    id: 1,
    name: "Alarma",
    edition: "PF1E",
    schoolName: "Abjuración",
    castingTime: "1 acción estándar",
    rangeText: null,
    durationText: "2 horas/nivel (D)",
    savingThrow: null,
    target: null,
    areaText: "emanación de 20 pies de radio",
    spellResistance: false,
    componentsV: true,
    componentsS: true,
    componentsF: true,
    focusDesc: "una campanita",
    description: "Suena.",
    classLevels: { WIZARD: 1 },
    ownerUserId: null,
    contentLocale: "es",
  } as unknown as Spell;
  const codex = {
    id: 1,
    edition: "PF1E",
    official: true,
    sources: [{ book: "PZO1110", title: "Core Rulebook", pages: "239" }],
    levels: [
      { kind: "CLASS", code: "WIZARD", name: "Mago", level: 1 },
      { kind: "DOMAIN", code: "FIRE", name: "Fuego", level: 3 },
      { kind: "DOMAIN", code: "SUN", name: "Sol", level: 2 },
      { kind: "BLOODLINE", code: "EFREETI", name: "Efreeti", level: 3 },
    ],
    descriptors: [],
  } as unknown as CodexSpell;

  it("CB-09: la salvación y el alcance vacíos dicen 'Sin datos', nunca 'Ninguna'", () => {
    renderWithIntl(<SpellStatBlock spell={spell} codex={codex} classNames={{ WIZARD: "Mago" }} />);
    const row = (label: string) => screen.getByText(label).closest("div")!;
    expect(within(row("Tiro de salvación")).getByText("Sin datos")).toBeInTheDocument();
    expect(within(row("Alcance")).getByText("Sin datos")).toBeInTheDocument();
    expect(screen.queryByText("Ninguna")).not.toBeInTheDocument();
    // Sin objetivo (usa área): la fila no se muestra.
    expect(screen.queryByText("Objetivo")).not.toBeInTheDocument();
    expect(within(row("Componentes")).getByText("V, S, F (una campanita)")).toBeInTheDocument();
  });

  it("CB-10: las listas de acceso se agrupan por tipo y van las fuentes del Codex", () => {
    renderWithIntl(<SpellStatBlock spell={spell} codex={codex} classNames={{ WIZARD: "Mago" }} />);
    expect(screen.getByText("Dominio: Fuego 3, Sol 2 · Linaje: Efreeti 3")).toBeInTheDocument();
    expect(screen.getByText("Core Rulebook")).toBeInTheDocument();
    renderWithIntl(<MissingValue />, { locale: "en" });
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});
