import { describe, expect, it } from "vitest";
import { formatNumberMap, hoursOf, isFinished, parseNumberMap, progressPercent, statusTone, withProfile } from "./campaign";

/** FP-01..06 (fabricación, Etapa 6; docs/testing.md). */
describe("fabricación en campaña", () => {
  it("FP-01 con perfil, el pedido mundano no lleva bonificador ni tirada", () => {
    const req = withProfile({ edition: "PF1E", dcRow: "martialWeapon", unitPriceCp: 1500, skillBonus: 7, d20: 12 });
    expect(req).toEqual({ dcRow: "martialWeapon", unitPriceCp: 1500 });
  });

  it("FP-02 con perfil, el fabricante mágico conserva solo la tirada y la metamagia", () => {
    const req = withProfile({
      type: "WONDROUS",
      itemId: 3,
      crafter: { casterLevel: 5, hasFeat: true, hasSpell: true, missingPrereqs: 1, skillBonus: 9, d20: 14, hasMetamagic: false },
    });
    expect(req).toEqual({ type: "WONDROUS", itemId: 3, crafter: { d20: 14, hasMetamagic: false } });
    expect(withProfile({ type: "RING", casterLevel: 3 })).toEqual({ type: "RING", casterLevel: 3 });
  });

  it("FP-03 avance hacia abajo y horas de un objeto mágico", () => {
    expect(progressPercent({ progressUnits: 999, targetUnits: 1000 })).toBe(99);
    expect(progressPercent({ progressUnits: 2000, targetUnits: 1000 })).toBe(100);
    expect(progressPercent({ progressUnits: 0, targetUnits: 0 })).toBe(0);
    expect(hoursOf({ progressUnits: 480, targetUnits: 960, unit: "MINUTE" })).toEqual({ done: 8, total: 16 });
    expect(hoursOf({ progressUnits: 1, targetUnits: 2, unit: "SEVENTH_CP" })).toBeNull();
  });

  it("FP-04 estados terminados y su tono", () => {
    expect(isFinished("CURSED")).toBe(true);
    expect(isFinished("REJECTED")).toBe(false);
    expect(statusTone("COMPLETED")).toBe("moss");
    expect(statusTone("PENDING_APPROVAL")).toBe("brass");
    expect(statusTone("DRAFT")).toBe("neutral");
  });

  it("FP-05 mapas de bonificadores: una línea por clave, con «=» o «:»", () => {
    const { map, invalid } = parseNumberMap("craft.weapons = 10\nspellcraft: -2\n\nno válida\nclimb = 1234");
    expect(map).toEqual({ "craft.weapons": 10, spellcraft: -2 });
    expect(invalid).toEqual(["no válida", "climb = 1234"]);
  });

  it("FP-06 el mapa vuelve al mismo texto", () => {
    expect(formatNumberMap({ "craft.weapons": 10, spellcraft: 12 })).toBe("craft.weapons = 10\nspellcraft = 12");
    expect(parseNumberMap(formatNumberMap({ a: 1 })).map).toEqual({ a: 1 });
    expect(formatNumberMap(null)).toBe("");
  });
});
