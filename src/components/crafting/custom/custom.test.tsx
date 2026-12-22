import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";

vi.mock("@/api/craftingRulesetsApi", () => ({
  listRulesets: vi.fn(),
  getRuleset: vi.fn(),
  createRuleset: vi.fn(),
  updateRuleset: vi.fn(),
  deleteRuleset: vi.fn(),
  changeRule: vi.fn(),
  addRule: vi.fn(),
  revertRule: vi.fn(),
  resetRuleset: vi.fn(),
  listShares: vi.fn(),
  setShares: vi.fn(),
  getRulesetMundaneOptions: vi.fn().mockReturnValue(new Promise(() => {})),
  getRulesetMagicOptions: vi.fn().mockReturnValue(new Promise(() => {})),
  calculateRulesetMundane: vi.fn(),
  calculateRulesetMagic: vi.fn(),
  rollRulesetCurse: vi.fn(),
}));
vi.mock("@/api/craftingApi", () => ({
  listCraftingRules: vi.fn().mockResolvedValue([]),
  getMundaneOptions: vi.fn().mockReturnValue(new Promise(() => {})),
  getMagicOptions: vi.fn().mockReturnValue(new Promise(() => {})),
  calculateMundane: vi.fn(),
  calculateMagic: vi.fn(),
  rollCurse: vi.fn(),
}));

import { getMundaneOptions } from "@/api/craftingApi";
import {
  changeRule,
  createRuleset,
  getRuleset,
  getRulesetMundaneOptions,
  listRulesets,
  listShares,
  setShares,
} from "@/api/craftingRulesetsApi";
import { RulesetApiProvider, useCraftingApi } from "@/lib/crafting/rulesetApi";
import { renderWithIntl } from "@/test/render";
import type { RulesetDetail, RulesetRule, RulesetSummary } from "@/types/craftingRulesets";
import { CustomCrafting } from "./CustomCrafting";
import { ParamsEditor } from "./ParamsEditor";
import { RuleCard } from "./RuleCard";
import { RulesetView } from "./RulesetView";
import { SharePanel } from "./SharePanel";

/** RZ-01..08: fabricador personalizado (D-44). */

const summary = (over: Partial<RulesetSummary> = {}): RulesetSummary => ({
  id: 5, name: "Mesa rápida", note: null, mine: true, ownerName: "director", replaced: 1, disabled: 1, added: 0,
  version: 3, createdAt: "2026-12-22T10:00:00Z", updatedAt: null, sharedIn: [], ...over,
});

const rule = (over: Partial<RulesetRule> = {}): RulesetRule => ({
  code: "R-MUN-11", kind: "CRAFT_COST", category: "MUNDANE", appliesTo: null, state: "OFFICIAL",
  name: "Coste de las materias primas", summary: "Un tercio del precio.", note: null, officialVersion: 1,
  sources: [{ bookCode: "PZO1110", bookTitle: "Reglas básicas", pages: "91" }],
  officialParams: { num: 1, den: 3 }, params: { num: 1, den: 3 }, editable: true, officialChanged: false, changedAt: null,
  ...over,
});

const detail = (over: Partial<RulesetDetail> = {}): RulesetDetail => ({
  ruleset: summary(),
  rules: [
    rule({ state: "REPLACED", params: { num: 1, den: 2 } }),
    rule({ code: "R-MAG-14", category: "MAGIC", name: "Horas por día", state: "DISABLED", params: null }),
  ],
  disabled: ["R-MAG-14"],
  canEdit: true,
  addableKinds: ["MATERIAL", "NOTE"],
  ...over,
});

beforeEach(() => vi.clearAllMocks());

function Probe() {
  const api = useCraftingApi();
  useEffect(() => {
    void api.getMundaneOptions("PF1E");
  }, [api]);
  return <p>{api.rulesetId === null ? "oficial" : `conjunto ${api.rulesetId}`}</p>;
}

describe("fabricador personalizado", () => {
  it("RZ-01 sin proveedor calcula con las reglas oficiales; con un conjunto, con sus endpoints", async () => {
    const { unmount } = renderWithIntl(<Probe />);
    expect(screen.getByText("oficial")).toBeInTheDocument();
    expect(getMundaneOptions).toHaveBeenCalledWith("PF1E");
    expect(getRulesetMundaneOptions).not.toHaveBeenCalled();
    unmount();

    renderWithIntl(<RulesetApiProvider rulesetId={5}><Probe /></RulesetApiProvider>);
    expect(screen.getByText("conjunto 5")).toBeInTheDocument();
    expect(getRulesetMundaneOptions).toHaveBeenCalledWith(5);
  });

  it("RZ-02 las reglas quitadas se muestran siempre, también en la pestaña de cálculo", async () => {
    vi.mocked(getRuleset).mockResolvedValue(detail());
    renderWithIntl(<RulesetView id={5} onBack={() => {}} onChanged={() => {}} />);
    const banner = await screen.findByText("Este conjunto quita 1 regla");
    expect(banner.closest("[role=status]")).toHaveTextContent("Horas por día (R-MAG-14)");
    expect(screen.getByRole("tab", { name: "Calcular" })).toHaveAttribute("aria-selected", "true");

    await userEvent.click(screen.getByRole("tab", { name: "Reglas" }));
    const card = screen.getByRole("article", { name: "Horas por día" });
    expect(within(card).getByText("Quitada")).toBeInTheDocument();
    expect(within(card).getByText("Quitada: este conjunto no la usa.")).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Volver a la oficial" })).toBeInTheDocument();
    // La pestaña de afuera también se llama «Reglas»: los id del DOM no se repiten.
    expect(document.getElementById("tab-rs-rules")).not.toBeNull();
  });

  it("RZ-03 un conjunto recibido es de solo lectura: sin botones para cambiarlo ni pestaña Compartir", async () => {
    vi.mocked(getRuleset).mockResolvedValue(detail({
      canEdit: false,
      ruleset: summary({ mine: false, ownerName: "dire", sharedIn: [{ campaignId: 2, campaignName: "La torre" }] }),
    }));
    renderWithIntl(<RulesetView id={5} onBack={() => {}} onChanged={() => {}} />);
    expect(await screen.findByText(/Te lo mandó dire para La torre/)).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Compartir" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Volver a las reglas oficiales" })).toBeNull();
    await userEvent.click(screen.getByRole("tab", { name: "Reglas" }));
    expect(screen.queryByRole("button", { name: "Cambiar valores" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Quitar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Agregar material" })).toBeNull();
  });

  it("RZ-04 cambiar un valor manda REPLACE con los valores nuevos y la versión del conjunto", async () => {
    const onAction = vi.fn().mockResolvedValue(true);
    renderWithIntl(<RuleCard rule={rule()} canEdit busy={false} onAction={onAction} />);
    await userEvent.click(screen.getByRole("button", { name: "Cambiar valores" }));
    const den = screen.getByLabelText("Denominador");
    await userEvent.clear(den);
    await userEvent.type(den, "2");
    expect(screen.getByText("Oficial: 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Guardar cambio" }));
    expect(onAction).toHaveBeenCalledWith({ type: "replace", code: "R-MUN-11", params: { num: 1, den: 2 }, note: null });

    vi.mocked(changeRule).mockResolvedValue(detail());
    vi.mocked(getRuleset).mockResolvedValue(detail({ rules: [rule()], disabled: [] }));
    renderWithIntl(<RulesetView id={5} onBack={() => {}} onChanged={() => {}} />);
    await userEvent.click(await screen.findByRole("tab", { name: "Reglas" }));
    const card = screen.getAllByRole("article", { name: "Coste de las materias primas" }).at(-1)!;
    await userEvent.click(within(card).getByRole("button", { name: "Quitar" }));
    await waitFor(() => expect(changeRule).toHaveBeenCalledWith(5, "R-MUN-11", { action: "DISABLE", note: null, version: 3 }));
  });

  it("RZ-05 el editor muestra el equivalente en po y deja editar como JSON", async () => {
    const onChange = vi.fn();
    renderWithIntl(<ParamsEditor value={{ cp: 150, takeTen: true }} official={{ cp: 300, takeTen: true }} onChange={onChange} />);
    expect(screen.getByText("Oficial: 300 · = 1,5 po")).toBeInTheDocument();
    expect(screen.getByText("cambiado")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Elegir 10" }));
    expect(onChange).toHaveBeenLastCalledWith({ cp: 150, takeTen: false });

    await userEvent.click(screen.getByRole("button", { name: "Editar como JSON" }));
    const box = screen.getByLabelText("Valores en JSON");
    await userEvent.clear(box);
    await userEvent.type(box, "[[]");
    expect(screen.getByText("No es un objeto JSON válido.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volver al formulario" })).toBeDisabled();
  });

  it("RZ-06 compartir manda los jugadores elegidos de esa campaña", async () => {
    vi.mocked(listShares).mockResolvedValue([{
      campaignId: 2, campaignName: "La torre", active: true,
      players: [{ userId: 7, username: "ana", shared: false }, { userId: 8, username: "beto", shared: true }],
    }]);
    vi.mocked(setShares).mockResolvedValue([]);
    renderWithIntl(<SharePanel rulesetId={5} />);
    const save = await screen.findByRole("button", { name: "Guardar" });
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: "ana" }));
    await userEvent.click(save);
    await waitFor(() => expect(setShares).toHaveBeenCalledWith(5, 2, [8, 7]));
  });

  it("RZ-07 la lista separa los conjuntos propios de los recibidos y crear abre el nuevo", async () => {
    vi.mocked(listRulesets).mockResolvedValue([
      summary(),
      summary({ id: 6, name: "Del otro", mine: false, ownerName: "dire", sharedIn: [{ campaignId: 2, campaignName: "La torre" }] }),
    ]);
    vi.mocked(createRuleset).mockResolvedValue(summary({ id: 9, name: "Nuevo", replaced: 0, disabled: 0 }));
    vi.mocked(getRuleset).mockReturnValue(new Promise(() => {}));
    renderWithIntl(<CustomCrafting />);
    const mine = await screen.findByRole("region", { name: "Mis conjuntos" });
    expect(within(mine).getByRole("heading", { name: "Mesa rápida" })).toBeInTheDocument();
    const shared = screen.getByRole("region", { name: "Me los mandaron" });
    expect(within(shared).getByText(/De dire, para La torre/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Nombre del conjunto nuevo"), "Nuevo");
    await userEvent.click(screen.getByRole("button", { name: "Crear" }));
    await waitFor(() => expect(createRuleset).toHaveBeenCalledWith({ name: "Nuevo" }));
    await waitFor(() => expect(getRuleset).toHaveBeenCalledWith(9));
  });

  it("RZ-08 una regla agregada se edita o se borra, pero no se «quita»", async () => {
    const onAction = vi.fn().mockResolvedValue(true);
    renderWithIntl(
      <RuleCard
        rule={rule({ code: "C-MAT-01", kind: "MATERIAL", name: "Oricalco", state: "ADDED", officialParams: null, params: { material: "ORICHALCUM" } })}
        canEdit
        busy={false}
        onAction={onAction}
      />,
    );
    expect(screen.getByText("Agregada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Quitar" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Borrar" }));
    expect(onAction).toHaveBeenCalledWith({ type: "revert", code: "C-MAT-01" });
  });
});
