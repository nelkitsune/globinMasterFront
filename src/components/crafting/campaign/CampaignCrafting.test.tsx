import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/craftingCampaignApi", () => ({ listInventory: vi.fn(), removeInventoryEntry: vi.fn() }));
vi.mock("@/api/codexApi", () => ({ searchCodex: vi.fn() }));

import { listInventory } from "@/api/craftingCampaignApi";
import { renderWithIntl } from "@/test/render";
import type { Construction, InventoryEntry, ProjectSummary } from "@/types/craftingCampaign";
import { ConstructionView } from "./ConstructionView";
import { InventoryList } from "./InventoryList";
import { ProjectList } from "./ProjectList";

/** CP-01..04 (fabricación, Etapa 6; docs/testing.md): piezas de la pestaña «Fabricación» de la campaña. */

const construction: Construction = {
  id: 1,
  name: "Anillo de protección",
  itemType: "RING",
  page: 479,
  aura: "abjuración débil",
  casterLevel: 5,
  slot: "anillo",
  costText: "1.000 po (+1)",
  costCp: null,
  requirementsText: "Forjar anillo, escudo de la fe, el creador debe ser de nivel 3 × el bonificador",
  requirements: [
    { position: 0, kind: "FEAT", text: "Forjar anillo", featId: 9, spellId: null, refName: "Forjar anillo", code: null, value: null, anyGroup: null, status: "MET", creationFeat: true },
    { position: 1, kind: "SPELL", text: "escudo de la fe", featId: null, spellId: 4, refName: "Escudo de la fe", code: null, value: null, anyGroup: null, status: "MISSING", creationFeat: false },
    { position: 2, kind: "CL_PER_BONUS", text: "nivel 3 ×", featId: null, spellId: null, refName: null, code: null, value: 3, anyGroup: null, status: "UNKNOWN", creationFeat: false },
  ],
  missing: 1,
  unknown: 1,
  hasFeat: true,
};

const summary = (over: Partial<ProjectSummary>): ProjectSummary => ({
  id: 1,
  characterId: 10,
  characterName: "Brena",
  kind: "MUNDANE",
  name: "Espada larga",
  status: "IN_PROGRESS",
  itemId: null,
  progressUnits: 5250,
  targetUnits: 10500,
  unit: "SEVENTH_CP",
  paid: { num: 500, den: 1, text: "5 po" },
  owed: { num: 0, den: 1, text: "0 po" },
  createdBy: "jugadora",
  mine: true,
  createdAt: "2026-12-21T00:00:00Z",
  updatedAt: null,
  version: 3,
  rulesetName: null,
  ...over,
});

describe("fabricación en la campaña", () => {
  it("CP-01 el bloque del libro sin perfil muestra solo el texto", () => {
    renderWithIntl(<ConstructionView construction={construction} />);
    expect(screen.getByRole("heading", { name: /Construcción/ })).toBeInTheDocument();
    expect(screen.getByText(/escudo de la fe, el creador/)).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("CP-02 comparado con el perfil: cada requisito con su estado y el resumen", () => {
    renderWithIntl(<ConstructionView construction={construction} compared />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Cumple");
    expect(items[0]).toHaveTextContent("(dote de creación)");
    expect(items[1]).toHaveTextContent("Falta");
    expect(items[2]).toHaveTextContent("Sin datos");
    expect(screen.getByText(/Falta 1 requisito: suma \+5 a la CD; 1 no se puede comprobar/)).toBeInTheDocument();
  });

  it("CP-03 la lista abre el detalle y muestra el avance", async () => {
    const onOpen = vi.fn();
    renderWithIntl(<ProjectList projects={[summary({}), summary({ id: 2, kind: "MAGIC", unit: "MINUTE", progressUnits: 480, targetUnits: 960, name: "Amuleto" })]} empty="vacío" onOpen={onOpen} />);
    expect(screen.getAllByText(/Avance: 50 %/)).toHaveLength(2);
    expect(screen.getByText(/8 de 16 h/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Amuleto/ }));
    expect(onOpen).toHaveBeenCalledWith(2);
  });

  it("CP-04 inventario: el jugador no ve el botón de quitar; el director sí", async () => {
    const rows: InventoryEntry[] = [{ id: 7, characterId: 10, characterName: "Brena", itemId: null, name: "Espada larga", quantity: 1, notes: null, projectId: 1, createdAt: "2026-12-21T00:00:00Z" }];
    vi.mocked(listInventory).mockResolvedValue(rows);
    const { unmount } = renderWithIntl(<InventoryList campaignId={5} dm={false} />);
    expect(await screen.findByRole("rowheader", { name: "Espada larga" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Quitar/ })).not.toBeInTheDocument();
    unmount();
    renderWithIntl(<InventoryList campaignId={5} dm />);
    expect(await screen.findByRole("button", { name: "Quitar Espada larga" })).toBeInTheDocument();
  });
});
