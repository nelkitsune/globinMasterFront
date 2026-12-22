import { describe, expect, it } from "vitest";
import type { CodexItem } from "@/types/codex";
import type { MaterialOption } from "@/types/crafting";
import { EMPTY_MATERIAL, isDoubleWeapon, isWeight, materialRequest, validateMaterial } from "./materialForm";

/** MF-04..06: el material especial del formulario y su pedido (el precio lo calcula el servidor). */

const options: MaterialOption[] = [
  { code: "MITHRAL", name: "mithril", rule: "R-MAT-40", requires: "MOSTLY_METAL", requiresText: "", masterworkIncluded: true, targets: [], firstEnhancement: false },
  { code: "DRAGONHIDE", name: "piel de dragón", rule: "R-MAT-50", requires: "ARMOR_OR_SHIELD", requiresText: "", masterworkIncluded: true, targets: [], firstEnhancement: false },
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
});
