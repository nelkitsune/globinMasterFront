import { describe, expect, it } from "vitest";
import type { CodexItem } from "@/types/codex";
import { EMPTY_POISON, buildPoisonRequest, validatePoisonStep } from "./poisonForm";

/** VN-01..03: formulario del asistente de venenos (fabricación, Etapa 4). */

const poison = { head: { id: 1984, name: "Veneno de escorpión Grande" } } as unknown as CodexItem;

describe("poisonForm", () => {
  it("VN-01: cada paso valida lo suyo", () => {
    expect(validatePoisonStep("poison", EMPTY_POISON)).toEqual({ item: "poisonRequired" });
    expect(validatePoisonStep("poison", { ...EMPTY_POISON, item: poison })).toEqual({});
    expect(validatePoisonStep("crafter", { ...EMPTY_POISON, skillBonus: "x" })).toEqual({ skillBonus: "skillBonusInvalid" });
    expect(validatePoisonStep("crafter", { ...EMPTY_POISON, skillBonus: "201" })).toEqual({ skillBonus: "skillBonusInvalid" });
    expect(validatePoisonStep("crafter", { ...EMPTY_POISON, skillBonus: "-3" })).toEqual({});
    expect(validatePoisonStep("conditions", { ...EMPTY_POISON, rollMode: "roll", d20: "21" })).toEqual({ d20: "d20Invalid" });
    expect(validatePoisonStep("conditions", { ...EMPTY_POISON, rollMode: "take10", d20: "21" })).toEqual({});
  });

  it("VN-02: el pedido lleva el objeto, el fabricante y «uso de venenos»; la tirada solo si se tira", () => {
    const f = { ...EMPTY_POISON, item: poison, skillBonus: "12", alchemyLab: true, poisonUse: true };
    expect(buildPoisonRequest(f)).toEqual({
      edition: "PF1E", itemId: 1984, skillBonus: 12, tools: "NORMAL", alchemyLab: true, poisonUse: true,
      period: "WEEK", raiseDc: false,
    });
    expect(buildPoisonRequest({ ...f, rollMode: "roll", d20: "7" })).toMatchObject({ d20: 7 });
  });

  it("VN-03: sin veneno no hay pedido; sin bonificador, solo la vista previa (con +0)", () => {
    expect(buildPoisonRequest(EMPTY_POISON, { preview: true })).toBeNull();
    const f = { ...EMPTY_POISON, item: poison };
    expect(buildPoisonRequest(f)).toBeNull();
    expect(buildPoisonRequest(f, { preview: true })).toMatchObject({ skillBonus: 0 });
  });
  it("VN-04: varias dosis y progreso en po viajan al pedido; con 1 dosis y sin marcar, no", () => {
    const f = { ...EMPTY_POISON, item: poison, skillBonus: "12" };
    expect(buildPoisonRequest(f)).not.toHaveProperty("quantity");
    expect(buildPoisonRequest(f)).not.toHaveProperty("progressInGold");
    expect(buildPoisonRequest({ ...f, quantity: "3", progressInGold: true })).toMatchObject({ quantity: 3, progressInGold: true });
    expect(validatePoisonStep("poison", { ...f, quantity: "0" })).toEqual({ quantity: "quantityInvalid" });
  });

});
