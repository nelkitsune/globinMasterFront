import { describe, expect, it } from "vitest";
import type { CodexItem } from "@/types/codex";
import type { MaterialOption } from "@/types/crafting";
import {
  EMPTY_MATERIAL,
  allowsMaterial,
  isDoubleWeapon,
  isWeight,
  materialPerPound,
  materialRequest,
  materialTargetOf,
  validateMaterial,
} from "./materialForm";

/** MF-04..06: el material especial del formulario y su pedido (el precio lo calcula el servidor). */

const options: MaterialOption[] = [
  { code: "MITHRAL", name: "mithril", rule: "R-MAT-40", requires: "MOSTLY_METAL", requiresText: "", masterworkIncluded: true, targets: [], firstEnhancement: false, perPoundTargets: [] },
  { code: "DRAGONHIDE", name: "piel de dragón", rule: "R-MAT-50", requires: "ARMOR_OR_SHIELD", requiresText: "", masterworkIncluded: true, targets: [], firstEnhancement: false, perPoundTargets: [] },
];

const item = (properties: string[]): CodexItem => ({
  head: { id: 7 }, category: "WEAPON", properties: properties.map((code) => ({ code, name: code })),
} as unknown as CodexItem);

describe("materialForm", () => {
  it("MF-04: valida material, confirmación, tipo y peso", () => {
    expect(validateMaterial(EMPTY_MATERIAL, { manual: false, required: true, options })).toEqual({ code: "materialRequired" });
    expect(validateMaterial(EMPTY_MATERIAL, { manual: false, required: false, options })).toEqual({});
    const mithril = { ...EMPTY_MATERIAL, code: "MITHRAL", weight: "dos" };
    expect(validateMaterial(mithril, { manual: true, required: true, options })).toEqual({
      composition: "materialComposition", kind: "materialKindRequired", weight: "materialWeightInvalid",
    });
    // Con el tipo fijo (objeto mágico) no lo pide; la piel de dragón no pide confirmación.
    expect(validateMaterial({ ...EMPTY_MATERIAL, code: "DRAGONHIDE" }, { manual: true, required: true, options, kind: "ARMOR" })).toEqual({});
    expect(isWeight("2,5")).toBe(true);
    expect(isWeight("0")).toBe(false);
  });

  it("MF-05: de la biblioteca solo manda el material, y las cabezas en un arma doble", () => {
    const m = { ...EMPTY_MATERIAL, code: "MITHRAL", composition: true, heads: "ONE" as const, weight: "4" };
    expect(materialRequest(m, { manual: false, item: item([]) })).toEqual({ code: "MITHRAL", composition: true });
    expect(isDoubleWeapon(item(["dbl"]))).toBe(true);
    expect(materialRequest(m, { manual: false, item: item(["dbl"]) })).toEqual({ code: "MITHRAL", composition: true, heads: "ONE" });
    expect(materialRequest(EMPTY_MATERIAL, { manual: false, item: null })).toBeUndefined();
  });

  it("MF-06: a mano manda el tipo, el manejo o la categoría y el peso", () => {
    const m = { ...EMPTY_MATERIAL, code: "MITHRAL", composition: true, kind: "WEAPON" as const, handling: "ONE_HANDED" as const, armorCategory: "HEAVY" as const, weight: "2,5" };
    expect(materialRequest(m, { manual: true, item: null })).toEqual({
      code: "MITHRAL", composition: true, kind: "WEAPON", handling: "ONE_HANDED", weightLb: "2.5",
    });
    expect(materialRequest(m, { manual: true, item: null, kind: "ARMOR" })).toEqual({
      code: "MITHRAL", composition: true, kind: "ARMOR", armorCategory: "HEAVY", weightLb: "2.5",
    });
    expect(materialRequest({ ...m, kind: "" }, { manual: true, item: null })).toBeUndefined();
  });

  /** MF-07..09: qué objetos llevan material y cuándo se cobra por libra (como `MaterialCraft.candidates`). */
  const mithral: MaterialOption = { ...options[0], targets: ["ARMOR_LIGHT", "ARMOR_MEDIUM", "ARMOR_HEAVY", "SHIELD", "ANY"], perPoundTargets: ["ANY"] };
  const adamantine: MaterialOption = { ...options[0], code: "ADAMANTINE", targets: ["AMMO", "ARMOR_LIGHT", "WEAPON"], perPoundTargets: [] };
  const lib = (over: Partial<CodexItem>): CodexItem => ({ ...item([]), ...over } as CodexItem);

  it("MF-07: llevan material las armas, armaduras, escudos y el equipo de metal o madera; no la comida, los consumibles ni la alquimia", () => {
    expect(allowsMaterial(lib({ category: "WEAPON" }), { manual: false })).toBe(true);
    expect(allowsMaterial(lib({ category: "GEAR", subtype: { code: "tool", name: "" } }), { manual: false })).toBe(true);
    expect(allowsMaterial(lib({ category: "GEAR", subtype: { code: "food", name: "" } }), { manual: false })).toBe(false);
    expect(allowsMaterial(lib({ category: "CONSUMABLE" }), { manual: false })).toBe(false);
    expect(allowsMaterial(null, { manual: false })).toBe(false);
    expect(allowsMaterial(null, { manual: true, rowSkill: "craft.alchemy" })).toBe(false);
    expect(allowsMaterial(null, { manual: true, rowSkill: "craft.other" })).toBe(true);
    expect(allowsMaterial(null, { manual: true, rowSkill: null })).toBe(false);
  });

  it("MF-08: el mithril se cobra por libra en un arma o una herramienta, pero no en una armadura; la adamantina nunca", () => {
    const sword = lib({ category: "WEAPON", handling: { code: "1h", name: "" } });
    const plate = lib({ category: "ARMOR", armorType: { code: "heavyArmor", name: "" } });
    const tools = lib({ category: "GEAR", subtype: { code: "tool", name: "" } });
    expect(materialTargetOf(sword)).toEqual({ kind: "WEAPON", handling: "ONE_HANDED" });
    expect(materialPerPound(mithral, materialTargetOf(sword))).toBe(true);
    expect(materialPerPound(mithral, materialTargetOf(tools))).toBe(true);
    expect(materialPerPound(mithral, materialTargetOf(plate))).toBe(false);
    expect(materialPerPound(adamantine, materialTargetOf(sword))).toBe(false);
    expect(materialPerPound(mithral, null)).toBe(false);
    expect(materialPerPound(undefined, materialTargetOf(sword))).toBe(false);
  });

  it("MF-09: con un objeto de la biblioteca, el peso del material va solo por libra y no puede pasar el del objeto", () => {
    const tools = lib({ category: "GEAR", subtype: { code: "tool", name: "" }, weight: 5 });
    const m = { ...EMPTY_MATERIAL, code: "MITHRAL", composition: true, weight: "2,5" };
    expect(materialRequest(m, { manual: false, item: tools, options: [mithral] })).toEqual({ code: "MITHRAL", composition: true, weightLb: "2.5" });
    expect(materialRequest({ ...m, code: "ADAMANTINE" }, { manual: false, item: tools, options: [adamantine] })).toEqual({ code: "ADAMANTINE", composition: true });
    expect(validateMaterial({ ...m, weight: "6" }, { manual: false, required: true, options: [mithral], item: tools })).toEqual({ weight: "materialWeightTooHigh" });
    expect(validateMaterial({ ...m, weight: "x" }, { manual: false, required: true, options: [mithral], item: tools })).toEqual({ weight: "materialWeightInvalid" });
    expect(validateMaterial(m, { manual: false, required: true, options: [mithral], item: tools })).toEqual({});
  });
});
