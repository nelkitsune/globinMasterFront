import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import type { ClassExtra, CodexClass, TypeHead } from "@/types/codex";
import { ClassTable, babText, linkSpecial } from "./ClassTable";

/**
 * CT-01..06: tabla por nivel de las clases (V73): "Especial" del libro, conjuros al día y conocidos, monje, y las
 * clases de prestigio (V75).
 */

const head: TypeHead = {
  id: 1, edition: "PF1E", name: "Clérigo", alternateName: "Cleric", contentLocale: "es", availableLocales: ["es", "en"], sources: [],
};

const cleric: CodexClass = {
  head, classType: "BASE", hitDie: 8, bab: "MED", fort: "HIGH", ref: "LOW", will: "HIGH", skillRanks: 2,
  castingType: "PREPARED", castingProgression: "HIGH", castingAbility: "WIS", spellTradition: "DIVINE", wealth: null,
};

const extra = (over: Partial<ClassExtra> = {}): ClassExtra => ({
  skills: [], backgroundSkills: [], armorProficiencies: [], weaponProficiencies: [],
  features: [
    { level: 1, id: 10, name: "Canalizar energía" },
    { level: 1, id: 11, name: "Aura" },
    { level: 1, id: 12, name: "Dominios" },
  ],
  alignment: "DEITY", bonusLanguages: [], spellsPerDayFrom: 0, spellsKnownFrom: null, bonusSlot: "DOMAIN",
  traits: [], options: [], spellClass: null, bookTables: {}, requirements: null,
  levels: [
    { level: 1, spellsPerDay: [3, 1], spellsKnown: [], special: "Aura, canalizar energía 1d6, dominios, oraciones", monk: null, spellsNote: null },
    { level: 3, spellsPerDay: [4, 2, 1], spellsKnown: [], special: "Canalizar energía 2d6", monk: null, spellsNote: null },
  ],
  ...over,
});

const row = (level: number) => screen.getAllByRole("row").find((r) => within(r).queryByRole("rowheader", { name: String(level) }))!;

describe("tabla por nivel", () => {
  it("CT-01: cada tramo de la columna Especial se enlaza con la aptitud que lo encabeza", () => {
    const parts = linkSpecial("Aura, canalizar energía 1d6, dominios, oraciones", extra().features);
    expect(parts).toEqual([
      { text: "Aura", id: 11 },
      { text: "canalizar energía 1d6", id: 10 },
      { text: "dominios", id: 12 },
      { text: "oraciones" },
    ]);
    expect(babText(11)).toBe("+11/+6/+1");
  });

  it("CT-02: el clérigo muestra la columna del libro, los conjuros con el +1 de dominio y la nota", () => {
    renderWithIntl(<ClassTable cls={cleric} extra={extra()} abilityHref={(id) => `/a/${id}`} />);
    expect(screen.getByRole("columnheader", { name: "Conjuros al día" })).toBeInTheDocument();
    const first = row(1);
    expect(within(first).getByRole("link", { name: "canalizar energía 1d6" })).toHaveAttribute("href", "/a/10");
    expect(within(first).getByText(/oraciones/)).toBeInTheDocument();
    expect(within(first).getAllByRole("cell").map((c) => c.textContent).slice(-3)).toEqual(["3", "1+1", "—"]);
    expect(within(row(2)).getAllByRole("cell").map((c) => c.textContent).slice(-3)).toEqual(["—", "—", "—"]);
    expect(screen.getByText(/un conjuro de dominio por nivel/)).toBeInTheDocument();
  });

  it("CT-03: sin la columna del libro (en inglés) quedan las aptitudes por nivel", () => {
    const en = extra({ levels: extra().levels.map((l) => ({ ...l, special: null })), bonusSlot: null });
    renderWithIntl(<ClassTable cls={cleric} extra={en} abilityHref={(id) => `/a/${id}`} />, { locale: "en" });
    expect(within(row(1)).getByRole("link", { name: "Canalizar energía" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "1st" })).toBeInTheDocument();
  });

  it("CT-04: los conjuros conocidos van en una tabla aparte desde los trucos", () => {
    const sorcerer = extra({
      spellsPerDayFrom: 1, spellsKnownFrom: 0, bonusSlot: null, features: [],
      levels: [{ level: 1, spellsPerDay: [3], spellsKnown: [4, 2], special: null, monk: null, spellsNote: null }],
    });
    renderWithIntl(<ClassTable cls={cleric} extra={sorcerer} abilityHref={(id) => `/a/${id}`} />);
    expect(screen.getByRole("heading", { name: "Conjuros conocidos" })).toBeInTheDocument();
    expect(screen.getAllByRole("table")).toHaveLength(2);
    expect(screen.getAllByRole("columnheader", { name: "0" })).toHaveLength(1);
  });

  it("CT-05: el monje suma sus columnas, con el movimiento en pies y metros", () => {
    const monk = extra({
      spellsPerDayFrom: null, bonusSlot: null, features: [],
      levels: [{ level: 3, spellsPerDay: [], spellsKnown: [], special: "Movimiento rápido", monk: { flurry: "+1/+1", unarmedDamage: "1d6", acBonus: 0, fastMovementFt: 10 }, spellsNote: null }],
    });
    renderWithIntl(<ClassTable cls={{ ...cleric, castingType: null }} extra={monk} abilityHref={(id) => `/a/${id}`} />);
    expect(screen.getByRole("columnheader", { name: "Ráfaga de golpes" })).toBeInTheDocument();
    expect(within(row(3)).getByText("+10 pies (3 m)")).toBeInTheDocument();
    expect(screen.getByText("*Daño de un monje Mediano.")).toBeInTheDocument();
  });

  it("CT-06: una clase de prestigio tiene 10 niveles, sus salvaciones y la columna de conjuros como texto", () => {
    const theurge: CodexClass = {
      ...cleric, classType: "PRESTIGE", hitDie: 6, bab: "LOW", fort: "LOW", ref: "LOW", will: "HIGH",
      castingType: null, castingProgression: null, castingAbility: null, spellTradition: null,
    };
    const prestige = extra({
      spellsPerDayFrom: null, bonusSlot: null, features: [{ level: 1, id: 20, name: "Conjuros combinados" }],
      levels: Array.from({ length: 10 }, (_, i) => ({
        level: i + 1, spellsPerDay: [], spellsKnown: [], monk: null,
        special: i === 0 ? "Conjuros combinados (1º)" : null,
        spellsNote: "+1/+1 nivel de una clase lanzadora de conjuros arcanos y divinos existente",
      })),
    });
    renderWithIntl(<ClassTable cls={theurge} extra={prestige} abilityHref={(id) => `/a/${id}`} />);
    expect(screen.getAllByRole("row")).toHaveLength(11);
    const cells = (l: number) => within(row(l)).getAllByRole("cell").map((c) => c.textContent);
    expect(cells(1).slice(0, 4)).toEqual(["+0", "+0", "+0", "+1"]);
    expect(cells(10).slice(0, 4)).toEqual(["+5", "+3", "+3", "+5"]);
    expect(within(row(1)).getByRole("link", { name: "Conjuros combinados (1º)" })).toHaveAttribute("href", "/a/20");
    expect(screen.getByRole("columnheader", { name: "Conjuros al día" })).toBeInTheDocument();
    expect(cells(2).at(-1)).toBe("+1/+1 nivel de una clase lanzadora de conjuros arcanos y divinos existente");
  });
});
