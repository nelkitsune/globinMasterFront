import { describe, expect, it } from "vitest";
import type { CodexItem } from "@/types/codex";
import type { CraftRowInfo } from "@/types/crafting";
import {
  EMPTY_FORM,
  allowsMasterwork,
  allowsRepair,
  buildRequest,
  formatFraction,
  isMultiplier,
  isPoison,
  masterworkKindsFor,
  needsComplexity,
  parseGp,
  parseIntIn,
  validateStep,
  type CraftForm,
} from "./form";

function item(category: string, id = 7): CodexItem {
  return {
    head: { id, edition: "PF1E", name: "Objeto", alternateName: null, contentLocale: "es", availableLocales: ["es"], sources: [] },
    category,
    subtype: null,
    priceCp: 1500,
    weight: null,
    handling: null,
    damageSmall: null,
    damageMedium: null,
    critRange: null,
    critMult: null,
    rangeFt: null,
    armorType: null,
    armorBonus: null,
    maxDex: null,
    armorCheckPenalty: null,
    spellFailure: null,
    slot: null,
    casterLevel: null,
    auraSchool: null,
    damageTypes: [],
    weaponGroups: [],
    properties: [],
  };
}

const form = (patch: Partial<CraftForm>): CraftForm => ({ ...EMPTY_FORM, ...patch });

describe("fabricación: formulario de mundanos", () => {
  it("FV-01: el precio en po pasa a pc con coma o punto y hasta 2 decimales", () => {
    expect(parseGp("15")).toBe(1500);
    expect(parseGp("2,5")).toBe(250);
    expect(parseGp("0.01")).toBe(1);
    expect(parseGp(" 1 500 ")).toBe(150000);
    expect(parseGp("1,234")).toBeNull();
    expect(parseGp("-3")).toBeNull();
    expect(parseGp("abc")).toBeNull();
    expect(parseGp("")).toBeNull();
  });

  it("FV-02: los enteros se validan con su rango", () => {
    expect(parseIntIn("+5", -200, 200)).toBe(5);
    expect(parseIntIn("-3", -200, 200)).toBe(-3);
    expect(parseIntIn("21", 1, 20)).toBeNull();
    expect(parseIntIn("1.5", 1, 20)).toBeNull();
  });

  it("FV-03: un objeto común de la biblioteca pide complejidad; armas, armaduras y escudos no", () => {
    expect(needsComplexity(item("GEAR"))).toBe(true);
    expect(needsComplexity(item("WEAPON"))).toBe(false);
    expect(needsComplexity(item("SHIELD"))).toBe(false);
    expect(validateStep("item", form({ item: item("GEAR") }))).toEqual({ dcRow: "complexityRequired" });
    expect(validateStep("item", form({ item: item("WEAPON") }))).toEqual({});
    expect(validateStep("item", form({}))).toEqual({ item: "itemRequired" });
  });

  it("FV-04: a mano piden fila, precio y, en armaduras, bonificador a la CA", () => {
    expect(validateStep("item", form({ source: "manual" }))).toEqual({ dcRow: "rowRequired", price: "priceInvalid" });
    expect(validateStep("item", form({ source: "manual", dcRow: "armorOrShield", price: "1500" }))).toEqual({ armorBonus: "armorBonusInvalid" });
    expect(validateStep("item", form({ source: "manual", dcRow: "armorOrShield", price: "1500", armorBonus: "9" }))).toEqual({});
  });

  it("FV-05: la Fuerza solo se valida en arcos compuestos (a mano o la fila que devolvió el servidor)", () => {
    expect(validateStep("options", form({ source: "manual", dcRow: "compositeBowStrength", strength: "11" }))).toEqual({ strength: "strengthInvalid" });
    expect(validateStep("options", form({ item: item("WEAPON"), strength: "11" }), "compositeBow")).toEqual({ strength: "strengthInvalid" });
    expect(validateStep("options", form({ item: item("WEAPON"), strength: "11" }), "martialWeapon")).toEqual({});
  });

  it("FV-06: el pedido con objeto de la biblioteca deja que el servidor deduzca precio y fila", () => {
    const req = buildRequest(form({ item: item("WEAPON", 1421), masterwork: true, skillBonus: "10" }));
    expect(req).toEqual({ edition: "PF1E", itemId: 1421, masterwork: "WEAPON", quantity: 1, skillBonus: 10 });
    // Un objeto común no admite gran calidad aunque quede marcada.
    expect(buildRequest(form({ item: item("GEAR"), dcRow: "typical", masterwork: true, skillBonus: "3" }))).toEqual({
      edition: "PF1E", itemId: 7, dcRow: "typical", quantity: 1, skillBonus: 3,
    });
  });

  it("FV-07: el pedido a mano lleva precio en pc, CA, arco y todas las condiciones", () => {
    const req = buildRequest(form({
      source: "manual", dcRow: "armorOrShield", price: "1500", armorBonus: "9", size: "LARGE", humanoid: false,
      skillBonus: "15", tools: "MASTERWORK", raiseDc: true, period: "DAY", rollMode: "roll", d20: "12", masterworkKind: "ARMOR",
    }));
    expect(req).toEqual({
      edition: "PF1E", dcRow: "armorOrShield", unitPriceCp: 150000, armorBonus: 9, masterwork: "ARMOR", quantity: 1,
      size: "LARGE", humanoid: false, skillBonus: 15, tools: "MASTERWORK", raiseDc: true, period: "DAY", d20: 12,
    });
    const bow = buildRequest(form({ source: "manual", dcRow: "compositeBowStrength", price: "100", strength: "2", skillBonus: "5", bow: "COMPOSITE_SHORT" }));
    expect(bow).toMatchObject({ bow: "COMPOSITE_SHORT", strength: 2, unitPriceCp: 10000 });
  });

  it("FV-08: sin bonificador no hay pedido final, pero sí vista previa con +0", () => {
    const f = form({ item: item("WEAPON") });
    expect(buildRequest(f)).toBeNull();
    expect(buildRequest(f, { preview: true })).toMatchObject({ skillBonus: 0 });
    expect(validateStep("crafter", f)).toEqual({ skillBonus: "skillBonusInvalid" });
    expect(validateStep("conditions", form({ rollMode: "roll", d20: "0" }))).toEqual({ d20: "d20Invalid" });
  });

  it("FV-09: las fracciones se muestran en decimal según el idioma", () => {
    expect(formatFraction(7, 2, "es")).toBe("3,5");
    expect(formatFraction(7, 2, "en")).toBe("3.5");
    expect(formatFraction(221, 1, "es")).toBe("221");
  });

  it("FV-14: el multiplicador de tamaño (D-10) acepta enteros, decimales y fracciones, y solo viaja fuera de Mediano", () => {
    for (const ok of ["4", "1/2", "1,5", "0.5", "1000"]) expect(isMultiplier(ok)).toBe(true);
    for (const bad of ["0", "0/2", "1/0", "-2", "1,234", "x", "", "1001", "2001/2"]) expect(isMultiplier(bad)).toBe(false);
    const manual = form({ source: "manual", dcRow: "martialWeapon", price: "15", skillBonus: "10", size: "HUGE" });
    expect(validateStep("options", { ...manual, sizeMultiplier: "mucho" }).sizeMultiplier).toBe("sizeMultiplierInvalid");
    expect(validateStep("options", manual)).toEqual({});
    expect(buildRequest({ ...manual, sizeMultiplier: " 4 " })).toMatchObject({ size: "HUGE", sizeMultiplier: "4" });
    expect(buildRequest(manual)).not.toHaveProperty("sizeMultiplier");
    expect(buildRequest({ ...manual, size: "MEDIUM", sizeMultiplier: "4" })).not.toHaveProperty("sizeMultiplier");
  });
  it("FV-16: el progreso en po (dote de alquimia) viaja solo si se marca; la cantidad siempre", () => {
    const f = form({ source: "manual", dcRow: "acid", price: "10", skillBonus: "10", quantity: "10" });
    expect(buildRequest(f)).toMatchObject({ quantity: 10 });
    expect(buildRequest(f)).not.toHaveProperty("progressInGold");
    expect(buildRequest({ ...f, progressInGold: true })).toMatchObject({ progressInGold: true, quantity: 10 });
  });

  /** FV-17..20: qué opciones admite cada objeto (gran calidad, reparar y veneno). */
  const rows: CraftRowInfo[] = [
    { key: "martialWeapon", name: "", skill: "craft.weapons", skillName: "", dc: 15, manual: false, masterwork: ["WEAPON", "DOUBLE_WEAPON", "AMMO"], repairable: true },
    { key: "typical", name: "", skill: "craft.other", skillName: "", dc: 10, manual: true, masterwork: ["TOOL"], repairable: true },
    { key: "acid", name: "", skill: "craft.alchemy", skillName: "", dc: 15, manual: false, masterwork: [], repairable: false },
  ];
  const poison = { ...item("CONSUMABLE", 1984), subtype: { code: "poison", name: "Veneno" } };
  const tool = { ...item("GEAR", 1028), subtype: { code: "tool", name: "Herramienta" } };

  it("FV-17: gran calidad en armas, armaduras y escudos; en herramientas solo con versión de gran calidad; nunca en venenos", () => {
    expect(allowsMasterwork(form({ item: item("WEAPON") }))).toBe(true);
    expect(allowsMasterwork(form({ item: tool }))).toBe(false);
    expect(allowsMasterwork(form({ item: tool }), { tool: { itemId: 1029, name: "", price: { num: 5500, den: 1, text: "" }, component: { num: 5000, den: 1, text: "" } } })).toBe(true);
    expect(allowsMasterwork(form({ item: poison }))).toBe(false);
    const manual = (dcRow: string) => form({ source: "manual", dcRow });
    expect(masterworkKindsFor(manual("martialWeapon"), rows, ["WEAPON", "TOOL"])).toEqual(["WEAPON"]);
    expect(masterworkKindsFor(manual("typical"), rows, ["WEAPON", "TOOL"])).toEqual(["TOOL"]);
    expect(allowsMasterwork(manual("acid"), { rows, available: ["WEAPON", "TOOL"] })).toBe(false);
  });

  it("FV-18: no se repara lo que se gasta al usarse (consumibles, alquimia, venenos)", () => {
    expect(allowsRepair(form({ item: item("WEAPON") }))).toBe(true);
    expect(allowsRepair(form({ item: item("CONSUMABLE") }))).toBe(false);
    expect(allowsRepair(form({ item: poison }))).toBe(false);
    expect(allowsRepair(form({ source: "manual", dcRow: "acid" }), rows)).toBe(false);
    expect(allowsRepair(form({ source: "manual", dcRow: "typical" }), rows)).toBe(true);
  });

  it("FV-19: un veneno no pide la complejidad y su pedido solo lleva dosis y «uso de venenos»", () => {
    expect(isPoison(poison)).toBe(true);
    expect(needsComplexity(poison)).toBe(false);
    const f = form({ item: poison, dcRow: "typical", masterwork: true, repair: true, size: "LARGE", quantity: "3", poisonUse: true, skillBonus: "12" });
    expect(buildRequest(f)).toEqual({ edition: "PF1E", itemId: 1984, quantity: 3, poisonUse: true, skillBonus: 12 });
    expect(validateStep("options", { ...f, quantity: "0" })).toEqual({ quantity: "quantityInvalid" });
  });

  it("FV-20: a mano, la herramienta de gran calidad manda cuánto cuesta de más", () => {
    const f = form({ source: "manual", dcRow: "typical", price: "5", masterworkKind: "TOOL", masterworkPrice: "50", skillBonus: "4" });
    expect(buildRequest(f)).toMatchObject({ masterwork: "TOOL", masterworkPriceCp: 5000 });
    expect(validateStep("options", { ...f, masterworkPrice: "0" })).toEqual({ masterworkPrice: "masterworkPriceInvalid" });
    expect(buildRequest({ ...f, masterworkPrice: "" })).toBeNull();
    expect(buildRequest(form({ item: tool, dcRow: "typical", masterwork: true, skillBonus: "4" }))).toMatchObject({ masterwork: "WEAPON" });
  });
});
