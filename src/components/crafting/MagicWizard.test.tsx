import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/craftingApi", () => ({
  getMagicOptions: vi.fn(),
  calculateMagic: vi.fn(),
  getMundaneOptions: vi.fn(),
  calculateMundane: vi.fn(),
  listCraftingRules: vi.fn(),
}));
vi.mock("@/api/codexApi", () => ({ searchCodex: vi.fn() }));

import { calculateMagic, getMagicOptions } from "@/api/craftingApi";
import { searchCodex } from "@/api/codexApi";
import { renderWithIntl } from "@/test/render";
import type { MagicCraftOptions, MagicCraftResult } from "@/types/crafting";
import { MagicResult } from "./MagicResult";
import { MagicWizard } from "./MagicWizard";

/** MV-07..10, MV-12..13, MV-16, MV-18 y MV-20: asistente de objetos mágicos (formularios por tipo, diseñador, pedido y resultado). */

const options: MagicCraftOptions = {
  edition: "PF1E",
  types: [
    { key: "WAND", label: "Varita", feat: "CRAFT_WAND", featLabel: "Fabricar varita", featCl: 5, skills: [{ key: "spellcraft", label: "Conocimiento de conjuros" }],
      pricing: "OFFICIAL", pricingLabel: "Oficial", form: "SPELL", slotted: null, maxSpellLevel: 4, charges: 50, minCasterLevel: null, notPersonal: false },
    { key: "WONDROUS", label: "Objeto maravilloso", feat: "CRAFT_WONDROUS", featLabel: "Fabricar objeto maravilloso", featCl: 3,
      skills: [{ key: "spellcraft", label: "Conocimiento de conjuros" }], pricing: "ESTIMATE", pricingLabel: "Estimado", form: "EFFECTS",
      slotted: null, maxSpellLevel: null, charges: null, minCasterLevel: null, notPersonal: false },
  ],
  spellClasses: [{ key: "WIZARD", label: "Mago" }],
  effectRows: [
    { key: "resistance", label: "Bonificador por resistencia a las salvaciones", mode: "SQUARE", min: null },
    { key: "continuous", label: "Conjuro continuo", mode: "SPELL", min: null },
  ],
  durations: [{ key: "DAY_OR_MORE", label: "24 horas o más" }],
  restrictions: [{ key: "NONE", label: "Sin restricciones de uso" }],
  maxEnhancement: 5,
  maxEffective: 10,
  minEnhancementWithAbility: 1,
  abilities: {},
  takeTen: true,
  maxEffects: 10,
  conflicts: [],
  metamagic: [
    { key: "HEIGHTEN_SPELL", label: "Intensificar conjuro", adjust: null },
    { key: "EMPOWER_SPELL", label: "Potenciar conjuro", adjust: 2 },
  ],
  maxMetamagicLevel: 9,
  ammunitionBatch: 50,
  doubleWeapon: true,
  repair: true,
  materials: [
    { code: "MITHRAL", name: "mithril", rule: "R-MAT-40", requires: "MOSTLY_METAL", requiresText: "El objeto es principalmente de metal",
      masterworkIncluded: true, targets: ["ARMOR_LIGHT", "ANY"], firstEnhancement: false, perPoundTargets: ["ANY"] },
    { code: "DRAGONHIDE", name: "piel de dragón", rule: "R-MAT-50", requires: "ARMOR_OR_SHIELD", requiresText: "Solo armaduras y escudos",
      masterworkIncluded: true, targets: ["ARMOR", "SHIELD"], firstEnhancement: false, perPoundTargets: [] },
  ],
};

const money = (num: number, text: string, den = 1) => ({ num, den, text });

const result: MagicCraftResult = {
  edition: "PF1E",
  type: "WAND",
  typeLabel: "Varita",
  pricing: "OFFICIAL",
  pricingLabel: "Oficial",
  item: null,
  baseItem: null,
  spell: { id: 829, name: "Bola de fuego", spellClass: "WIZARD", spellClassLabel: "Mago", level: 3, personal: false, classes: [] },
  abilities: [],
  marketPrice: money(1125000, "11.250 po"),
  basePrice: money(1125000, "11.250 po"),
  creationCost: money(562500, "5625 po"),
  creationCostCharge: money(562500, "5625 po"),
  suppliedItem: null,
  itemCasterLevel: 5,
  minCasterLevel: 5,
  feat: "CRAFT_WAND",
  featLabel: "Fabricar varita",
  skills: [{ key: "spellcraft", label: "Conocimiento de conjuros" }],
  dc: 10,
  check: { bonus: 12, takeTen: true, d20: 10, total: 22, outcome: "SUCCESS", outcomeLabel: "éxito", successFaces: 20, failFaces: 0, curseFaces: 0 },
  requirements: [
    { key: "feat", text: "Fabricar varita", status: "MET", dcPlus: 0, rule: "R-MAG-01" },
    { key: "spell", text: "Tener el conjuro", status: "BLOCKING", dcPlus: 0, rule: "R-MAG-05" },
  ],
  ready: false,
  hours: money(96, "96"),
  days: money(12, "12"),
  charges: 50,
  official: true,
  complete: true,
  steps: [{ key: "crafting.step.spellItem", text: "Precio: 3 × 5 × 750 po = 11.250 po.", rule: "R-MAG-60" }],
  notes: [],
  unsupported: [],
  rules: [{ code: "R-MAG-60", version: 1, status: "VERIFIED", origin: "OFFICIAL", name: "Varitas" }],
  effectiveSpellLevel: null,
  batch: null,
  repair: null,
  cursedVariants: [],
  material: null,
  prerequisites: [],
};

beforeEach(() => {
  vi.mocked(getMagicOptions).mockResolvedValue(options);
  vi.mocked(calculateMagic).mockResolvedValue(result);
});

const toItemStep = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole("button", { name: "Siguiente" }));
  expect(screen.getByRole("heading", { name: "Objeto" })).toBeInTheDocument();
};

describe("MagicWizard", () => {
  it("MV-07: una varita a mano valida el paso y manda el pedido completo, con el fabricante", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MagicWizard onCategory={vi.fn()} />);
    await toItemStep(user);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Elegí el tipo de objeto.")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "WAND");
    expect(screen.getByText(/Dote: Fabricar varita \(nivel de lanzador 5\)/)).toBeInTheDocument();
    await user.click(screen.getByLabelText("Escribir el nivel a mano"));
    await user.type(screen.getByLabelText(/Nivel de conjuro/), "3");
    await user.selectOptions(screen.getByLabelText(/Clase que lanza/), "WIZARD");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    // Fabricante
    await user.click(screen.getByLabelText(/Indicar los datos del fabricante/));
    await user.type(screen.getByLabelText(/Nivel de lanzador del fabricante/), "5");
    await user.type(screen.getByLabelText(/Bonificador de la prueba \(Conocimiento de conjuros\)/), "12");
    await user.click(screen.getByLabelText(/Tiene el conjuro/));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    // Condiciones
    await user.click(screen.getByLabelText(/Trabajar con prisa/));
    await user.click(screen.getByRole("button", { name: "Calcular" }));
    expect(await screen.findByRole("heading", { name: "Resultado" })).toBeInTheDocument();
    expect(calculateMagic).toHaveBeenLastCalledWith({
      edition: "PF1E", type: "WAND", casterLevel: undefined, spellLevel: 3, spellClass: "WIZARD", personalRange: false, componentGp: undefined,
      crafter: { casterLevel: 5, hasFeat: true, hasSpell: false, missingPrereqs: 0, skillBonus: 12, d20: undefined },
      rush: true, adventuring: false, distracted: false,
    });
  });

  it("MV-16: los requisitos del libro son casillas (sin marcar faltan) y los otros se agregan con nombre", async () => {
    vi.mocked(calculateMagic).mockResolvedValue({ ...result, prerequisites: [
      { key: "p1", kind: "SPELL", text: "esfera de prueba", status: "UNKNOWN" },
      { key: "g1", kind: "SPELL", text: "escudo o rayo", status: "UNKNOWN" },
    ] });
    const user = userEvent.setup();
    renderWithIntl(<MagicWizard onCategory={vi.fn()} />);
    await toItemStep(user);
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "WAND");
    await user.click(screen.getByLabelText("Escribir el nivel a mano"));
    await user.type(screen.getByLabelText(/Nivel de conjuro/), "3");
    await user.selectOptions(screen.getByLabelText(/Clase que lanza/), "WIZARD");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByLabelText(/Indicar los datos del fabricante/));
    await user.type(screen.getByLabelText(/Nivel de lanzador del fabricante/), "5");
    await user.type(screen.getByLabelText(/Bonificador de la prueba \(Conocimiento de conjuros\)/), "12");
    expect(screen.queryByLabelText(/Otros requisitos que no cumple/)).not.toBeInTheDocument();
    const book = await screen.findByRole("group", { name: "Requisitos del libro" });
    expect(within(book).getByLabelText("Lo cumplo: esfera de prueba")).not.toBeChecked();
    await user.click(within(book).getByLabelText("Lo cumplo: esfera de prueba"));
    await user.click(screen.getByRole("button", { name: "Agregar otro requisito" }));
    await user.type(screen.getByLabelText("Requisito 1"), "Ser enano");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Calcular" }));
    await waitFor(() => expect(calculateMagic).toHaveBeenLastCalledWith(expect.objectContaining({
      crafter: expect.objectContaining({ missingRequirements: ["g1"], missingPrereqs: 1 }),
    })));
  });

  it("MV-18: las aptitudes se filtran según el tipo de arma; sin dato se ven todas con un aviso", async () => {
    vi.mocked(getMagicOptions).mockResolvedValue({ ...options, types: [...options.types, { key: "WEAPON", label: "Arma", feat: "CRAFT_ARMS", featLabel: "Fabricar armas y armaduras mágicas", featCl: 5, skills: [], pricing: "OFFICIAL", pricingLabel: "Oficial", form: "ENHANCEMENT", slotted: null, maxSpellLevel: null, charges: null, minCasterLevel: null, notPersonal: false }], abilities: { WEAPON: [
      { id: 1, name: "Defensora", bonus: 1, price: null, casterLevel: null, uses: ["MELEE"] },
      { id: 2, name: "Distante", bonus: 1, price: null, casterLevel: null, uses: ["RANGED"] },
      { id: 3, name: "Compasiva", bonus: 1, price: null, casterLevel: null, uses: ["MELEE", "RANGED"] },
      { id: 4, name: "Sin dato", bonus: 1, price: null, casterLevel: null, uses: null },
    ] } });
    const user = userEvent.setup();
    renderWithIntl(<MagicWizard onCategory={vi.fn()} />);
    await toItemStep(user);
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "WEAPON");
    await user.click(screen.getByLabelText("Escribir el precio a mano"));
    await user.type(screen.getByLabelText(/Precio del objeto base/), "315");
    await user.selectOptions(screen.getByLabelText(/Bonificador por mejora/), "1");
    // Sin indicar el tipo: todas, con aviso.
    expect(screen.getByText(/No se sabe si el arma es cuerpo a cuerpo o a distancia/)).toBeInTheDocument();
    for (const n of ["Defensora", "Distante", "Compasiva", "Sin dato"]) expect(screen.getByLabelText(`${n} (+1)`)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Tipo de arma"), "RANGED");
    expect(screen.queryByText(/No se sabe si el arma es cuerpo a cuerpo o a distancia/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Defensora (+1)")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Distante (+1)"));
    await user.click(screen.getByLabelText("Compasiva (+1)"));
    // Al pasar a cuerpo a cuerpo, la elegida que no corresponde se descarta.
    await user.selectOptions(screen.getByLabelText("Tipo de arma"), "MELEE");
    expect(screen.queryByLabelText("Distante (+1)")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Compasiva (+1)")).toBeChecked();
    await waitFor(() => expect(calculateMagic).toHaveBeenLastCalledWith(expect.objectContaining({
      weaponUse: "MELEE", abilityIds: [3],
    })));
  });

  it("MV-08: el diseñador agrega efectos, pide el espacio y muestra la duración solo en el conjuro continuo", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MagicWizard onCategory={vi.fn()} />);
    await toItemStep(user);
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "WONDROUS");
    await user.type(screen.getByLabelText(/Nivel de lanzador del objeto/), "5");
    await user.selectOptions(screen.getByLabelText(/^Efecto 1/), "resistance");
    expect(screen.getByLabelText(/^Bonificador/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Bonificador/), "2");
    await user.click(screen.getByRole("button", { name: "Agregar efecto" }));
    await user.selectOptions(screen.getByLabelText(/^Efecto 2/), "continuous");
    expect(screen.getByLabelText(/Duración del conjuro/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Indicá si ocupa un espacio del cuerpo.")).toBeInTheDocument();
    await user.click(screen.getByLabelText(/No, no ocupa espacio/));
    // Con dos efectos sin espacio aparece la opción de efectos parecidos.
    expect(screen.getByLabelText(/Los efectos son parecidos/)).toBeInTheDocument();
    // El conjuro de un efecto arranca en la biblioteca; acá se escribe a mano.
    await user.click(screen.getByLabelText("Escribirlo a mano"));
    await user.type(screen.getAllByLabelText(/Nivel de conjuro/)[0], "1");
    await user.selectOptions(screen.getByLabelText(/Duración del conjuro/), "DAY_OR_MORE");
    await waitFor(() =>
      expect(calculateMagic).toHaveBeenLastCalledWith(expect.objectContaining({
        type: "WONDROUS", casterLevel: 5, slotted: false,
        effects: [
          expect.objectContaining({ row: "resistance", value: 2 }),
          expect.objectContaining({ row: "continuous", value: 1, duration: "DAY_OR_MORE" }),
        ],
      }))
    );
    const preview = screen.getByRole("complementary", { name: "Vista previa" });
    await waitFor(() => expect(within(preview).getByText("11.250 po")).toBeInTheDocument());
  });

  it("MV-20: un efecto continuo toma el conjuro de la biblioteca (sin nivel a mano) y el ⓘ explica el campo", async () => {
    const user = userEvent.setup();
    const seeInvisible = { id: 2001, name: "Ver lo invisible", levels: [{ kind: "CLASS", code: "WIZARD", name: "Mago", level: 2 }] };
    vi.mocked(searchCodex).mockResolvedValue({ items: [seeInvisible], total: 1 } as never);
    renderWithIntl(<MagicWizard onCategory={vi.fn()} />);
    await toItemStep(user);
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "WONDROUS");
    await user.type(screen.getByLabelText(/Nivel de lanzador del objeto/), "3");
    await user.selectOptions(screen.getByLabelText(/^Efecto 1/), "continuous");
    // Con la biblioteca no se pide el nivel: lo pone el conjuro.
    expect(screen.getByLabelText("Buscar en la biblioteca")).toBeChecked();
    expect(screen.queryByLabelText(/Nivel de conjuro/)).not.toBeInTheDocument();
    // El ⓘ del efecto se abre y explica la Tabla 15-29.
    const infos = screen.getAllByRole("button", { name: "Más información" });
    const effectInfo = infos.find((b) => b.getAttribute("aria-describedby") && document.getElementById(b.getAttribute("aria-describedby")!)?.textContent?.startsWith("Efecto 1"));
    expect(effectInfo).toBeDefined();
    await user.click(effectInfo!);
    expect(screen.getByText(/según la Tabla 15-29/)).toBeVisible();
    await user.type(screen.getByLabelText("Buscar el conjuro"), "ver");
    await user.click(await screen.findByRole("radio", { name: /Ver lo invisible/ }));
    expect(screen.getByText("Nivel según la clase: Mago 2")).toBeInTheDocument();
    await user.click(screen.getByLabelText(/No, no ocupa espacio/));
    await user.selectOptions(screen.getByLabelText(/Duración del conjuro/), "DAY_OR_MORE");
    await waitFor(() =>
      expect(calculateMagic).toHaveBeenLastCalledWith(expect.objectContaining({
        type: "WONDROUS", casterLevel: 3,
        effects: [expect.objectContaining({ row: "continuous", spellId: 2001, duration: "DAY_OR_MORE" })],
      }))
    );
  });

  it("MV-09: el paso de categoría cambia de asistente", async () => {
    const user = userEvent.setup();
    const onCategory = vi.fn();
    renderWithIntl(<MagicWizard onCategory={onCategory} />);
    expect(await screen.findByLabelText(/Objeto mágico/)).toBeChecked();
    await user.click(screen.getByLabelText(/Objeto mundano/));
    expect(onCategory).toHaveBeenCalledWith("mundane");
    // Cuatro categorías: los venenos y los materiales especiales van dentro de «Objeto mundano».
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    await user.click(screen.getByLabelText(/Objeto maldito/));
    expect(onCategory).toHaveBeenCalledWith("cursed");
    await user.click(screen.getByLabelText(/Reparar un objeto mágico/));
    expect(onCategory).toHaveBeenCalledWith("repair");
  });

  it("MV-12: reparar salta el fabricante y la prisa, y el pedido lleva repair", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MagicWizard onCategory={vi.fn()} repair />);
    expect(await screen.findByLabelText(/Reparar un objeto mágico/)).toBeChecked();
    expect(screen.queryByRole("button", { name: /Fabricante/ })).not.toBeInTheDocument();
    await toItemStep(user);
    expect(screen.getByText(/la reparación cuesta la mitad del coste de crearlo/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "WAND");
    expect(screen.queryByLabelText(/Mejorar un objeto/)).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Escribir el nivel a mano"));
    await user.type(screen.getByLabelText(/Nivel de conjuro/), "3");
    await user.selectOptions(screen.getByLabelText(/Clase que lanza/), "WIZARD");
    // Metamagia: Intensificar pide el nivel.
    await user.click(screen.getByLabelText(/Intensificar conjuro/));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Elegí el nivel intensificado.")).toBeInTheDocument();
    await user.click(screen.getByLabelText(/Intensificar conjuro/));
    await user.click(screen.getByLabelText(/Potenciar conjuro \(\+2 niveles\)/));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("heading", { name: "Condiciones" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/Trabajar con prisa/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Calcular" }));
    expect(calculateMagic).toHaveBeenLastCalledWith({
      edition: "PF1E", type: "WAND", casterLevel: undefined, spellLevel: 3, spellClass: "WIZARD", personalRange: false,
      componentGp: undefined, metamagic: ["EMPOWER_SPELL"], repair: true, adventuring: false, distracted: false,
    });
  });
});

describe("MagicResult", () => {
  it("MV-10: muestra los requisitos con su estado, el bloqueo, la prueba y la regla de cada paso", () => {
    renderWithIntl(<MagicResult result={result} />);
    expect(screen.getByRole("heading", { name: "Varita: Bola de fuego" })).toBeInTheDocument();
    expect(screen.getByText("No se puede crear")).toBeInTheDocument();
    expect(screen.getByText("Impide crear")).toBeInTheDocument();
    expect(screen.getByText("Cumple")).toBeInTheDocument();
    expect(screen.getByText("De 20 caras: 20 éxito, 0 fallo, 0 objeto maldito")).toBeInTheDocument();
    expect(screen.getByText("12 días")).toBeInTheDocument();
    expect(screen.getAllByText("R-MAG-60").length).toBeGreaterThan(0);
    expect(screen.queryByText(/estimación con la Tabla 15-29/)).not.toBeInTheDocument();
  });

  it("MV-13: la reparación muestra sus componentes y su tiempo, sin CD ni requisitos", () => {
    renderWithIntl(<MagicResult result={{
      ...result, dc: 0, check: null, requirements: [], ready: true, effectiveSpellLevel: 5,
      repair: { cost: money(281250, "2.812,5 po"), costCharge: money(281250, "2.812,5 po"), hours: money(48, "48"), days: money(6, "6") },
    }} />);
    expect(screen.getByRole("heading", { name: /Reparación · Varita: Bola de fuego/ })).toBeInTheDocument();
    expect(screen.getByText("Componentes para repararlo")).toBeInTheDocument();
    expect(screen.getByText("6 días")).toBeInTheDocument();
    expect(screen.getByText("Nivel del espacio (metamagia)")).toBeInTheDocument();
    expect(screen.queryByText("CD")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Requisitos" })).not.toBeInTheDocument();
  });
});
