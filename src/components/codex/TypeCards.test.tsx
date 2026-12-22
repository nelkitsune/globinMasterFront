import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import type { CodexClass, CodexItem, CodexRace, TypeHead } from "@/types/codex";
import { ClassResultCard, ItemResultCard, RaceResultCard } from "./ResultCards";
import { critText, signed } from "./typeDisplay";

/** TC-01..05: tarjetas y formatos de los tipos de PF1 completo (objetos, clases, razas…). */

const head = (over: Partial<TypeHead> = {}): TypeHead => ({
  id: 1,
  edition: "PF1E",
  name: "Espada larga",
  alternateName: "Longsword",
  contentLocale: "es",
  availableLocales: ["es", "en"],
  sources: [],
  ...over,
});

const sword: CodexItem = {
  head: head(),
  category: "WEAPON",
  subtype: { code: "martial", name: "Marcial" },
  priceCp: 1500,
  weight: 4,
  handling: { code: "1h", name: "A una mano" },
  damageSmall: "1d6",
  damageMedium: "1d8",
  critRange: 19,
  critMult: 2,
  rangeFt: null,
  armorType: null,
  armorBonus: null,
  maxDex: null,
  armorCheckPenalty: null,
  spellFailure: null,
  slot: null,
  casterLevel: null,
  auraSchool: null,
  damageTypes: [{ code: "S", name: "Cortante" }],
  weaponGroups: [],
  properties: [],
};

describe("formatos", () => {
  it("TC-01: crítico con rango solo si no es 20, y VD con signo", () => {
    expect(critText({ critRange: 19, critMult: 2 })).toBe("19–20/×2");
    expect(critText({ critRange: 20, critMult: 3 })).toBe("×3");
    expect(critText({ critRange: null, critMult: null })).toBeNull();
    expect([signed(2), signed(-1), signed(0)]).toEqual(["+2", "−1", "+0"]);
  });
});

describe("tarjetas", () => {
  it("TC-02: el objeto muestra categoría, daño, crítico y el precio en la moneda que da entero", () => {
    renderWithIntl(<ItemResultCard item={sword} href="/x" />);
    expect(screen.getByText("15 po")).toBeInTheDocument();
    expect(screen.getByText(/Arma · Marcial · 1d8 · 19–20\/×2 · Cortante/)).toBeInTheDocument();
    renderWithIntl(<ItemResultCard item={{ ...sword, head: head({ id: 2 }), priceCp: 5 }} href="/y" />);
    expect(screen.getByText("5 pc")).toBeInTheDocument();
  });

  it("TC-03: una entrada solo en inglés lleva el distintivo EN", () => {
    renderWithIntl(<ItemResultCard item={{ ...sword, head: head({ name: "Aldori Sword", alternateName: null, contentLocale: "en", availableLocales: ["en"] }) }} href="/x" />);
    expect(screen.getByRole("heading", { name: "Aldori Sword" })).toHaveAttribute("lang", "en");
    expect(screen.getByText("EN")).toBeInTheDocument();
  });

  it("TC-04: la clase muestra el dado de golpe y la progresión traducida", () => {
    const cls: CodexClass = {
      head: head({ name: "Mago" }),
      classType: "BASE",
      hitDie: 6,
      bab: "LOW",
      fort: "LOW",
      ref: "LOW",
      will: "HIGH",
      skillRanks: 2,
      castingType: "PREPARED",
      castingProgression: "HIGH",
      castingAbility: "INT",
      spellTradition: "ARCANE",
      wealth: "2d6 * 10",
    };
    renderWithIntl(<ClassResultCard cls={cls} href="/x" />);
    expect(screen.getByText("d6")).toBeInTheDocument();
    expect(screen.getByText("De personaje · Ataque Bajo · Arcana")).toBeInTheDocument();
  });

  it("TC-05: la raza ordena los modificadores por característica", () => {
    const race: CodexRace = {
      head: head({ name: "Enano" }),
      group: "CORE",
      size: { code: "MEDIUM", name: "Mediano" },
      creatureType: { code: "humanoid", name: "Humanoide" },
      speeds: { land: 20 },
      abilityMods: { CHA: -2, CON: 2, WIS: 2 },
    };
    renderWithIntl(<RaceResultCard race={race} href="/x" />);
    expect(screen.getByText("Mediano · Humanoide · +2 Con, +2 Sab, −2 Car")).toBeInTheDocument();
  });
});
