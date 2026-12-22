import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/craftingApi", () => ({
  getMundaneOptions: vi.fn(),
  calculateMundane: vi.fn(),
  listCraftingRules: vi.fn(),
}));
vi.mock("@/api/codexApi", () => ({ searchCodex: vi.fn() }));

import { calculateMundane, getMundaneOptions } from "@/api/craftingApi";
import { renderWithIntl } from "@/test/render";
import type { MundaneCraftOptions, MundaneCraftResult } from "@/types/crafting";
import { Stepper } from "@/components/ui";
import { CraftResult } from "./CraftResult";
import { MundaneWizard } from "./MundaneWizard";

/** FV-10..13 y FV-15: asistente de objetos mundanos (pasos, validación, pedido al servidor y resultado). */

const options: MundaneCraftOptions = {
  edition: "PF1E",
  rows: [
    { key: "martialWeapon", name: "Arma cuerpo a cuerpo o arrojadiza marcial", skill: "craft.weapons", skillName: "Artesanía (armas)", dc: 15, manual: false },
    { key: "armorOrShield", name: "Armadura o escudo", skill: "craft.armor", skillName: "Artesanía (armaduras)", dc: 10, manual: false },
    { key: "typical", name: "Objeto típico (olla de hierro)", skill: "craft.other", skillName: "Artesanía", dc: 10, manual: true },
  ],
  sizes: [{ key: "MEDIUM", label: "Mediano" }, { key: "LARGE", label: "Grande" }],
  masterwork: [{ key: "NONE", label: "Normal" }, { key: "WEAPON", label: "Arma de gran calidad" }],
  tools: [{ key: "NORMAL", label: "Herramientas de artesano" }],
  takeTen: true,
  takeTwenty: false,
  dcRaise: 10,
  maxStrength: 10,
  conflicts: [],
  weaponSizeRows: ["martialWeapon"],
  weaponSizes: [
    { key: "MEDIUM", label: "Mediano", book: { num: 1, den: 1, text: "1" }, suggested: null },
    { key: "LARGE", label: "Grande", book: { num: 2, den: 1, text: "2" }, suggested: null },
    { key: "HUGE", label: "Enorme", book: null, suggested: { num: 4, den: 1, text: "4" } },
  ],
  materials: [
    { code: "MITHRAL", name: "mithril", rule: "R-MAT-40", requires: "MOSTLY_METAL", requiresText: "El objeto es principalmente de metal",
      masterworkIncluded: true, targets: ["ARMOR_LIGHT", "ANY"], firstEnhancement: false },
    { code: "DRAGONHIDE", name: "piel de dragón", rule: "R-MAT-50", requires: "ARMOR_OR_SHIELD", requiresText: "Solo armaduras y escudos",
      masterworkIncluded: true, targets: ["ARMOR", "SHIELD"], firstEnhancement: false },
  ],
};

const money = (num: number, text: string, den = 1) => ({ num, den, text });

const result: MundaneCraftResult = {
  edition: "PF1E",
  item: null,
  row: options.rows[0],
  period: "WEEK",
  marketPrice: money(1500, "15 po"),
  rawMaterials: money(500, "5 po"),
  rawMaterialsCharge: money(500, "5 po"),
  totalDays: money(7, "7/2", 2),
  checkBonus: 10,
  modifiers: [],
  components: [{
    key: "STANDARD", label: "Objeto", price: money(1500, "15 po"), dc: 15, rawMaterials: money(500, "5 po"), ruinCost: money(250, "2,5 po"),
    estimate: { takeTen: true, d20: 10, total: 20, outcome: "SUCCESS", outcomeLabel: "éxito", margin: 5, progressPerCheck: money(3000, "30 po"),
      checks: 1, periods: money(1, "1/2", 2), odds: { success: 16, noProgress: 4, ruin: 0 } },
  }],
  official: true,
  complete: true,
  steps: [{ key: "crafting.step.raw.STANDARD", text: "Materia prima del objeto: 15 po × 1/3 = 5 po.", rule: "R-MUN-11" }],
  notes: [],
  unsupported: [],
  rules: [{ code: "R-MUN-11", version: 1, status: "VERIFIED", origin: "OFFICIAL", name: "Materia prima: un tercio del precio" }],
  poison: null,
  material: null,
  batch: null,
};

beforeEach(() => {
  vi.mocked(getMundaneOptions).mockResolvedValue(options);
  vi.mocked(calculateMundane).mockResolvedValue(result);
});

describe("Stepper", () => {
  it("FV-10: marca el paso actual y solo deja volver a los visitados", async () => {
    const onSelect = vi.fn();
    renderWithIntl(<Stepper label="Pasos" current={1} reached={2} onSelect={onSelect}
      steps={[{ key: "a", label: "Uno" }, { key: "b", label: "Dos" }, { key: "c", label: "Tres" }, { key: "d", label: "Cuatro" }]} />);
    const nav = screen.getByRole("navigation", { name: "Pasos" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons[1]).toHaveAttribute("aria-current", "step");
    expect(buttons[1]).toBeDisabled();
    expect(buttons[3]).toBeDisabled();
    await userEvent.click(buttons[2]);
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});

describe("MundaneWizard", () => {
  it("FV-11: a mano, valida cada paso y manda el pedido completo al servidor", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MundaneWizard />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText("Lo cargo a mano"));
    // Sin fila ni precio no avanza.
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Elegí el tipo de objeto.")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "martialWeapon");
    await user.type(screen.getByLabelText(/Precio \(po\)/), "15");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    // Opciones: se deja todo como está.
    expect(screen.getByRole("heading", { name: "Opciones" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Ingresá un bonificador entre -200 y 200.")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Bonificador de/), "10");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Calcular" }));
    expect(await screen.findByRole("heading", { name: "Resultado" })).toBeInTheDocument();
    expect(calculateMundane).toHaveBeenLastCalledWith({
      edition: "PF1E", dcRow: "martialWeapon", unitPriceCp: 1500, quantity: 1, skillBonus: 10,
    });
    expect(screen.getByText("Materia prima del objeto: 15 po × 1/3 = 5 po.")).toBeInTheDocument();
  });

  it("FV-12: la vista previa muestra lo que calculó el servidor antes del resultado", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MundaneWizard />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText("Lo cargo a mano"));
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "martialWeapon");
    await user.type(screen.getByLabelText(/Precio \(po\)/), "15");
    const preview = screen.getByRole("complementary", { name: "Vista previa" });
    await waitFor(() => expect(within(preview).getByText("15 po")).toBeInTheDocument());
    expect(calculateMundane).toHaveBeenCalledWith(expect.objectContaining({ unitPriceCp: 1500, skillBonus: 0 }));
  });

  it("FV-15: un arma de un tamaño que el libro no da pide el multiplicador y ofrece el sugerido (D-10)", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MundaneWizard />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText("Lo cargo a mano"));
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "martialWeapon");
    await user.type(screen.getByLabelText(/Precio \(po\)/), "15");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    // Grande lo da el libro: no pide multiplicador.
    await user.selectOptions(screen.getByLabelText(/Tamaño del arma/), "LARGE");
    expect(screen.queryByLabelText(/Multiplicador del precio/)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Tamaño del arma/), "HUGE");
    expect(screen.getByText(/El libro no dice cuánto cuesta un arma de tamaño Enorme/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Multiplicador del precio/), "mucho");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText(/Escribí un número mayor que 0 y hasta 1000/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText(/Multiplicador del precio/));
    await user.click(screen.getByRole("button", { name: "Usar × 4" }));
    expect(screen.getByLabelText(/Multiplicador del precio/)).toHaveValue("4");
    await waitFor(() => expect(calculateMundane).toHaveBeenLastCalledWith(expect.objectContaining({ size: "HUGE", sizeMultiplier: "4" })));
  });
});

describe("MundaneWizard con material especial", () => {
  it("MF-01: el material es obligatorio, pide la confirmación y el tipo a mano, y va en el pedido", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MundaneWizard material />);
    expect(await screen.findByLabelText(/Material especial/)).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText("Lo cargo a mano"));
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "martialWeapon");
    await user.type(screen.getByLabelText(/Precio \(po\)/), "15");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    // Sin material no avanza.
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Elegí un material.")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/^Material/), "MITHRAL");
    expect(screen.getByText("Su precio ya incluye la gran calidad.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Confirmá de qué está hecho el objeto: el material lo exige.")).toBeInTheDocument();
    expect(screen.getByText("Elegí qué tipo de objeto es.")).toBeInTheDocument();
    await user.click(screen.getByLabelText(/El objeto es principalmente de metal/));
    const kind = screen.getAllByLabelText(/Tipo de objeto/).find((el) => el.closest("fieldset")?.textContent?.includes("Material especial"))!;
    await user.selectOptions(kind, "WEAPON");
    await user.type(screen.getByLabelText(/Peso \(lb\)/), "4");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("heading", { name: "Fabricante" })).toBeInTheDocument();
    await waitFor(() => expect(calculateMundane).toHaveBeenLastCalledWith(expect.objectContaining({
      material: { code: "MITHRAL", composition: true, kind: "WEAPON", weightLb: "4" },
    })));
  });

  it("MF-02: la piel de dragón no pide confirmación de metal ni madera", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MundaneWizard material />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText("Lo cargo a mano"));
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "armorOrShield");
    await user.type(screen.getByLabelText(/Precio \(po\)/), "250");
    await user.type(screen.getByLabelText(/Bonificador a la CA/), "7");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.selectOptions(screen.getByLabelText(/^Material/), "DRAGONHIDE");
    expect(screen.queryByRole("checkbox", { name: /metal|madera/ })).not.toBeInTheDocument();
  });
});

describe("CraftResult", () => {
  it("MF-03: muestra los efectos del material con su regla", () => {
    renderWithIntl(<CraftResult result={{
      ...result,
      material: { code: "MITHRAL", name: "mithril", rule: "R-MAT-40", masterworkIncluded: true,
        effects: [{ key: "crafting.material.effect.acpFrom", text: "Penalizador de armadura: −4 → −1.", rule: "R-MAT-40" }] },
    }} />);
    expect(screen.getByRole("heading", { name: /Objeto de mithril/ })).toBeInTheDocument();
    expect(screen.getByText("Penalizador de armadura: −4 → −1.")).toBeInTheDocument();
  });

  it("LT-01: la casilla del progreso en po aparece solo en Artesanía (alquimia) y viaja en el pedido", async () => {
    vi.mocked(getMundaneOptions).mockResolvedValue({
      ...options,
      rows: [...options.rows, { key: "acid", name: "Ácido", skill: "craft.alchemy", skillName: "Artesanía (alquimia)", dc: 15, manual: false }],
    });
    const user = userEvent.setup();
    renderWithIntl(<MundaneWizard />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText("Lo cargo a mano"));
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "martialWeapon");
    await user.type(screen.getByLabelText(/Precio \(po\)/), "15");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.queryByLabelText(/Mido el progreso en po/)).not.toBeInTheDocument();
    // Vuelve al objeto y elige el ácido: ahora sí.
    await user.click(screen.getByRole("button", { name: "Atrás" }));
    await user.click(screen.getByRole("button", { name: "Atrás" }));
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "acid");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.clear(screen.getByLabelText(/Cantidad/));
    await user.type(screen.getByLabelText(/Cantidad/), "10");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText(/Mido el progreso en po/));
    await user.type(screen.getByLabelText(/Bonificador de/), "10");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Calcular" }));
    await waitFor(() => expect(calculateMundane).toHaveBeenLastCalledWith(
      expect.objectContaining({ dcRow: "acid", quantity: 10, progressInGold: true })));
  });

  it("LT-02: con varias unidades, el resultado dice cuántas se terminan por período y lo que sobra", () => {
    const batch = { quantity: 10, unitPrice: money(1000, "10 po"), unitsPerPeriod: 3, carry: money(0, "0 po") };
    const { unmount } = renderWithIntl(<CraftResult result={{ ...result, batch }} />);
    expect(screen.getByText("Por semana: se terminan 3 de 10.")).toBeInTheDocument();
    unmount();
    renderWithIntl(<CraftResult result={{ ...result, batch: { ...batch, unitsPerPeriod: 2, carry: money(800, "8 po") } }} />);
    expect(screen.getByText("Por semana: se terminan 2 de 10 y sobran 8 po para el siguiente.")).toBeInTheDocument();
  });

  it("FV-13: lo no calculado se avisa y cada paso muestra su regla", () => {
    renderWithIntl(<CraftResult result={{
      ...result,
      official: false,
      complete: false,
      totalDays: null,
      unsupported: [{ key: "crafting.unsupported.repairTime", text: "El libro no dice cuánto tarda una reparación.", rule: "R-MUN-20" }],
    }} />);
    expect(screen.getByText("Partes que no se calcularon")).toBeInTheDocument();
    expect(screen.getByText("Incluye reglas no oficiales")).toBeInTheDocument();
    expect(screen.getByText("Sin calcular")).toBeInTheDocument();
    expect(screen.getAllByText("R-MUN-11").length).toBeGreaterThan(0);
    expect(screen.getByText(/éxito 16\/20/)).toBeInTheDocument();
    expect(screen.getByText("0,5 semanas")).toBeInTheDocument();
  });
});
