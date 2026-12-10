import { describe, expect, it } from "vitest";
import { coins } from "@/test/treasuryFixtures";
import { amountError, cleanInput, formatGold, hasAmount, hasAmountErrors, nonZeroParts, toCopper } from "./coins";

// TF-01..05 (tesorería, Etapa C)
describe("monedas en el front", () => {
  it("TF-01: acepta coma o punto y respeta los decimales de cada moneda", () => {
    expect(amountError("175,5", "PO")).toBeNull();
    expect(amountError("175.55", "PO")).toBeNull();
    expect(amountError("1,555", "PO")).toBe("decimals");
    expect(amountError("1,500", "PO")).toBeNull(); // los ceros finales no cuentan
    expect(amountError("1,5", "PC")).toBe("decimals");
    expect(amountError("2,125", "PT")).toBeNull();
    expect(amountError("", "PO")).toBeNull();
  });

  it("TF-02: rechaza signos, letras y separadores de miles", () => {
    for (const bad of ["-5", "+5", "abc", "1.000,5", "1e3", ","]) expect(amountError(bad, "PO")).toBe("format");
  });

  it("TF-03: una cantidad vale si hay al menos una moneda distinta de cero y ningún error", () => {
    expect(hasAmount({ po: "0", pp: "0,0" })).toBe(false);
    expect(hasAmount({ po: "0,5" })).toBe(true);
    expect(hasAmountErrors({ po: "1", pc: "1,5" })).toBe(true);
    expect(cleanInput({ pt: " ", po: " 12 ", pc: "" })).toEqual({ po: "12" });
  });

  it("TF-04: el equivalente en oro es exacto aunque supere el entero seguro de JavaScript", () => {
    expect(formatGold(toCopper(coins({ po: 175, pp: 5 })), "es-AR")).toBe("175,5");
    expect(formatGold(toCopper(coins({ po: 1, pc: 5 })), "en-US")).toBe("1.05");
    expect(formatGold(toCopper(coins({ po: 3 })), "es-AR")).toBe("3");
    // 10¹⁵ PT + 1 PC = 10¹⁸ + 1 PC: con números de JavaScript se perdería el cobre.
    const huge = toCopper({ pt: 1e15, po: 0, pp: 0, pc: 1, totalCp: 0 });
    expect(huge.toString()).toBe("1000000000000000001");
    expect(formatGold(huge, "en-US")).toBe("10,000,000,000,000,000.01");
  });

  it("TF-05: solo muestra las monedas que hay, de mayor a menor", () => {
    expect(nonZeroParts(coins({ pc: 3, po: 2 }))).toEqual([{ d: "PO", value: 2 }, { d: "PC", value: 3 }]);
  });
});
