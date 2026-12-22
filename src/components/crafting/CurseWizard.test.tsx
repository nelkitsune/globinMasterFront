import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/craftingApi", () => ({
  getMagicOptions: vi.fn(),
  getMundaneOptions: vi.fn(),
  calculateMundane: vi.fn(),
  rollCurse: vi.fn(),
  listCraftingRules: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/api/codexApi", () => ({ searchCodex: vi.fn() }));

import { getMagicOptions, getMundaneOptions, rollCurse } from "@/api/craftingApi";
import { renderWithIntl } from "@/test/render";
import type { CurseResult, MagicCraftOptions, MundaneCraftOptions } from "@/types/crafting";
import { CurseResultView } from "./CurseResultView";
import { CurseWizard } from "./CurseWizard";
import { PoisonWizard } from "./PoisonWizard";

/** MW-01..04: objetos malditos y venenos en la herramienta de fabricación (Etapa 4). */

const magicOptions = {
  edition: "PF1E",
  types: [
    { key: "WEAPON", label: "Arma" },
    { key: "WONDROUS", label: "Objeto maravilloso" },
  ],
} as unknown as MagicCraftOptions;

const base: CurseResult = {
  edition: "PF1E",
  code: "INTERMITTENT",
  codeName: "Funcionamiento intermitente",
  rolls: [{ tableId: 23, tableName: "Tabla 15-27", die: 40, min: 36, max: 45, text: "Funcionamiento intermitente", item: null, rule: "R-MAL-02" }],
  dice: [40],
  needsChoice: true,
  intermittent: null,
  intermittentOptions: [
    { key: "UNRELIABLE", label: "Poco fiable" },
    { key: "DEPENDENT", label: "Dependiente" },
    { key: "UNCONTROLLED", label: "Incontrolado" },
  ],
  unreliablePercent: 5,
  uncontrolledPercent: 5,
  saveDc: null,
  removeDc: 19,
  identifyMargin: 10,
  requirements: [],
  variants: [{ id: 2004, name: "Espada -2 maldita", origin: "cualquier arma mágica" }],
  official: true,
  unsupported: [],
  rules: [{ code: "R-MAL-02", version: 1, status: "VERIFIED", origin: "OFFICIAL", name: "Tabla 15-27" }],
};

beforeEach(() => {
  vi.mocked(getMagicOptions).mockResolvedValue(magicOptions);
  vi.mocked(getMundaneOptions).mockResolvedValue({ tools: [], conflicts: [], dcRaise: 10, takeTen: true } as unknown as MundaneCraftOptions);
  vi.mocked(rollCurse).mockReset();
});

describe("CurseWizard", () => {
  it("MW-01: valida las tiradas y el NL, y manda tipo, NL y tiradas", async () => {
    const user = userEvent.setup();
    vi.mocked(rollCurse).mockResolvedValue(base);
    renderWithIntl(<CurseWizard onCategory={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("heading", { name: "Maldición" })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Tirada en la Tabla 15-27/), "101");
    await user.type(screen.getByLabelText(/Nivel de lanzador del objeto/), "25");
    await user.click(screen.getByRole("button", { name: "Tirar la maldición" }));
    expect(screen.getByText("Una tirada de d% va de 1 a 100.")).toBeInTheDocument();
    expect(screen.getByText("El nivel de lanzador va de 1 a 20.")).toBeInTheDocument();
    expect(rollCurse).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/Tirada en la Tabla 15-27/));
    await user.type(screen.getByLabelText(/Tirada en la Tabla 15-27/), "40");
    await user.clear(screen.getByLabelText(/Nivel de lanzador del objeto/));
    await user.type(screen.getByLabelText(/Nivel de lanzador del objeto/), "9");
    await user.selectOptions(screen.getByLabelText(/Tipo de objeto/), "WEAPON");
    await user.click(screen.getByRole("button", { name: "Tirar la maldición" }));
    expect(rollCurse).toHaveBeenLastCalledWith({ edition: "PF1E", type: "WEAPON", casterLevel: 9, rolls: [40] });
    expect(await screen.findByRole("heading", { name: "Resultado" })).toBeInTheDocument();
  });

  it("MW-02: el funcionamiento intermitente pide la variedad y repite el pedido con las mismas tiradas", async () => {
    const user = userEvent.setup();
    vi.mocked(rollCurse).mockResolvedValueOnce(base).mockResolvedValueOnce({
      ...base, needsChoice: false, intermittent: "DEPENDENT", intermittentOptions: [], dice: [40, 12],
      rolls: [...base.rolls, { tableId: 52, tableName: "Situaciones", die: 12, min: 11, max: 15, text: "De noche", item: null, rule: "R-MAL-03" }],
    });
    renderWithIntl(<CurseWizard onCategory={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Tirar la maldición" }));
    expect(rollCurse).toHaveBeenLastCalledWith({ edition: "PF1E" });
    expect(await screen.findByRole("group", { name: "¿Qué funcionamiento intermitente?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seguir" })).toBeDisabled();
    await user.click(screen.getByLabelText(/Dependiente/));
    await user.click(screen.getByRole("button", { name: "Seguir" }));
    expect(rollCurse).toHaveBeenLastCalledWith({ edition: "PF1E", rolls: [40], intermittent: "DEPENDENT" });
    expect(await screen.findByText("De noche")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "¿Qué funcionamiento intermitente?" })).not.toBeInTheDocument();
  });
});

describe("CurseResultView", () => {
  it("MW-03: el objeto de la Tabla 15-28, los requisitos, las CD y los malditos posibles", () => {
    renderWithIntl(
      <CurseResultView result={{
        ...base, code: "SPECIFIC", needsChoice: false, intermittentOptions: [], saveDc: 15,
        requirements: ["El objeto debe usarse al menos 1 vez/día."],
        rolls: [...base.rolls, { tableId: 289, tableName: "Tabla 15-28", die: 40, min: 36, max: 40, text: "Espada -2 maldita", item: { id: 2004, name: "Espada -2 maldita" }, rule: "R-MAL-06" }],
      }} />,
    );
    expect(screen.getAllByRole("link", { name: "Espada -2 maldita" })[0]).toHaveAttribute("href", "/biblioteca/pf1/objetos/2004");
    expect(screen.getByRole("link", { name: "Tabla 15-28" })).toHaveAttribute("href", "/biblioteca/pf1/tablas/289");
    expect(screen.getByText("El objeto debe usarse al menos 1 vez/día.")).toBeInTheDocument();
    expect(screen.getByText("CD de las salvaciones").nextSibling).toHaveTextContent("15");
    expect(screen.getByText("CD para quitar la maldición").nextSibling).toHaveTextContent("19");
    expect(screen.getByRole("heading", { name: "Objetos malditos específicos que podría dar" })).toBeInTheDocument();
    expect(screen.getByText(/creación: cualquier arma mágica/)).toBeInTheDocument();
  });
});

describe("PoisonWizard", () => {
  it("MW-04: el paso del veneno pide elegir uno de la biblioteca", async () => {
    const user = userEvent.setup();
    renderWithIntl(<PoisonWizard onCategory={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("heading", { name: "Veneno" })).toBeInTheDocument();
    expect(screen.getByText(/Artesanía \(alquimia\), con la CD de su salvación de Fortaleza/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Elegí un veneno de la biblioteca.")).toBeInTheDocument();
  });
});
