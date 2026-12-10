import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithIntl } from "@/test/render";
import { clearLocalRolls, LOCAL_ROLLS_KEY, LOCAL_ROLLS_MAX, pushLocalRoll, readLocalRolls } from "@/lib/dice/localHistory";
import type { DiceRoll } from "@/types/dice";
import { appendDie } from "./FormulaField";
import { GroupRollForm } from "./GroupRollForm";
import { hasInvalidModifier, toModifiers } from "./ModifiersEditor";
import { RollCard } from "./RollCard";
import { RollForm } from "./RollForm";

const roll = (over: Partial<DiceRoll> = {}): DiceRoll => ({
  id: 1, campaignId: 3, kind: "SINGLE", visibility: "PUBLIC", label: "Percepción", baseFormula: "2d20kh1+3",
  attributeName: null, encounterRound: null, authorId: 2, authorUsername: "mago", createdAt: "2026-12-08T15:00:00Z",
  results: [{
    characterId: 7, targetName: "Brena", hiddenCharacter: false, formula: "2d20kh1+3-5", total: 16, attributeMissing: false,
    breakdown: [
      { kind: "DICE", count: 2, sides: 20, keep: "kh", keepCount: 1, rolls: [4, 18], kept: [false, true], value: 18, label: null },
      { kind: "CONSTANT", count: null, sides: null, keep: null, keepCount: null, rolls: null, kept: null, value: 3, label: null },
      { kind: "MODIFIER", count: null, sides: null, keep: null, keepCount: null, rolls: null, kept: null, value: -5, label: "distraído" },
    ],
  }],
  ...over,
});

// DT-01..05 (Etapa 4 de la reforma)
describe("gestor de tiradas", () => {
  beforeEach(() => sessionStorage.clear());

  it("DT-01: la tarjeta muestra el total, los dados descartados, los modificadores con nombre y los distintivos", () => {
    renderWithIntl(<RollCard roll={roll({ visibility: "SECRET", encounterRound: 3 })} />);
    const card = screen.getByRole("article", { name: "Percepción" });
    expect(within(card).getByText("16")).toBeInTheDocument();
    expect(within(card).getByText("Brena")).toBeInTheDocument();
    expect(within(card).getByText("4")).toHaveClass("line-through");
    expect(within(card).getByText("(descartado)", { exact: false })).toBeInTheDocument();
    expect(within(card).getByText("distraído")).toBeInTheDocument();
    expect(within(card).getByText("Secreta")).toBeInTheDocument();
    expect(within(card).getByText("Combate · ronda 3")).toBeInTheDocument();
  });

  it("DT-02: un PNJ oculto sale anónimo y una grupal muestra una fila por objetivo", () => {
    const base = roll().results[0];
    renderWithIntl(
      <RollCard roll={roll({ kind: "GROUP", label: null, attributeName: "Percepción", results: [
        { ...base, characterId: null, targetName: null, hiddenCharacter: true, total: 9 },
        { ...base, targetName: "Goblin 3", total: 12, attributeMissing: true },
      ] })} />
    );
    expect(screen.getByText("Personaje oculto")).toBeInTheDocument();
    expect(screen.getByText("Goblin 3")).toBeInTheDocument();
    expect(screen.getByText("Grupal · 2")).toBeInTheDocument();
    expect(screen.getByText(/No tiene ese atributo/)).toBeInTheDocument();
  });

  it("DT-03: el formulario arma la tirada con los dados rápidos y los modificadores; solo el director tira en secreto", async () => {
    const user = userEvent.setup();
    const onRoll = vi.fn().mockResolvedValue(undefined);
    const { unmount } = renderWithIntl(<RollForm onRoll={onRoll} campaign={{ isDm: true, characters: [{ id: 7, name: "Brena" }] }} />);
    await user.click(screen.getByRole("button", { name: "Sumar un d20" }));
    await user.type(screen.getByLabelText(/Fórmula/), "+5");
    await user.click(screen.getByRole("button", { name: "Agregar modificador" }));
    await user.type(screen.getByLabelText("Valor del modificador 1"), "-5");
    await user.type(screen.getByLabelText("Nombre del modificador 1"), "distraído");
    await user.click(screen.getByRole("button", { name: "Agregar modificador" }));
    await user.type(screen.getByLabelText("Valor del modificador 2"), "+4");
    await user.selectOptions(screen.getByLabelText("Personaje"), "7");
    await user.click(screen.getByLabelText(/Tirada secreta/));
    await user.click(screen.getByRole("button", { name: "Tirar en secreto" }));
    expect(onRoll).toHaveBeenCalledWith({
      formula: "1d20+5", label: null, characterId: 7, visibility: "SECRET", inCombat: false,
      modifiers: [{ label: "distraído", value: -5 }, { label: null, value: 4 }],
    });
    unmount();

    renderWithIntl(<RollForm onRoll={onRoll} campaign={{ isDm: false, characters: [] }} />);
    expect(screen.queryByLabelText(/Tirada secreta/)).not.toBeInTheDocument();
  });

  it("DT-04: la grupal manda cada objetivo con sus modificadores, también los nombres libres", async () => {
    const user = userEvent.setup();
    const onRoll = vi.fn().mockResolvedValue(undefined);
    renderWithIntl(<GroupRollForm onRoll={onRoll} characters={[{ id: 1, name: "Guardia" }, { id: 2, name: "Exploradora" }]} />);
    await user.type(screen.getByLabelText(/Fórmula base/), "+10");
    await user.type(screen.getByLabelText(/Atributo de la ficha/), "Percepción");
    await user.click(screen.getByLabelText("Guardia"));
    await user.type(screen.getByLabelText("Nombre de otro objetivo"), "Goblin 3{Enter}");
    const selected = screen.getByRole("list", { name: "Objetivos elegidos" });
    await user.click(within(selected).getByRole("button", { name: "Modificadores de Guardia" }));
    await user.click(within(selected).getByRole("button", { name: "Agregar modificador" }));
    await user.type(within(selected).getByLabelText("Valor del modificador 1"), "-5");
    await user.click(screen.getByRole("button", { name: "Tirar para 2 objetivos" }));
    expect(onRoll).toHaveBeenCalledWith(expect.objectContaining({
      formula: "1d20+10", attributeName: "Percepción", visibility: "PUBLIC",
      targets: [{ characterId: 1, modifiers: [{ label: null, value: -5 }] }, { name: "Goblin 3", modifiers: [] }],
    }));
  });

  it("DT-05: utilidades y el historial local de la pestaña (máximo 50, se vacía)", () => {
    expect(appendDie("", 20)).toBe("1d20");
    expect(appendDie("1d20+5 ", 6)).toBe("1d20+5+1d6");
    expect(toModifiers([{ key: "a", label: " x ", value: "+3" }, { key: "b", label: "", value: "0" }, { key: "c", label: "", value: "" }]))
      .toEqual([{ label: "x", value: 3 }]);
    expect(hasInvalidModifier([{ key: "a", label: "", value: "2.5" }])).toBe(true);

    for (let i = 0; i < LOCAL_ROLLS_MAX + 5; i++) pushLocalRoll(roll({ id: null, label: `T${i}` }));
    const list = readLocalRolls();
    expect(list).toHaveLength(LOCAL_ROLLS_MAX);
    expect(list[0].label).toBe(`T${LOCAL_ROLLS_MAX + 4}`);
    expect(list.every((r) => r.localKey)).toBe(true);
    clearLocalRolls();
    expect(sessionStorage.getItem(LOCAL_ROLLS_KEY)).toBeNull();
  });
});
