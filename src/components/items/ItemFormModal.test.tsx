import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/itemsApi", () => ({
  createItem: vi.fn(),
  updateItem: vi.fn(),
  getItem: vi.fn(),
  getItemTranslations: vi.fn(),
}));
vi.mock("@/api/codexApi", () => ({
  getCodexFacets: vi.fn(),
}));

import { createItem, getItem, getItemTranslations } from "@/api/itemsApi";
import { getCodexFacets } from "@/api/codexApi";
import { renderWithIntl } from "@/test/render";
import type { CodexFacets, CodexItem } from "@/types/codex";
import type { ItemResponse } from "@/types/items";
import { ItemFormModal } from "./ItemFormModal";

/** OC-01..06: formulario de objeto casero (campos por categoría, validación, duplicar, objetos mágicos por tipo). */

const facets = {
  groups: {
    subtype: [{ code: "martial", name: "Marcial", count: 1 }],
    handling: [{ code: "1h", name: "A una mano", count: 1 }],
    damageType: [{ code: "slashing", name: "Cortante", count: 1 }],
    weaponGroup: [{ code: "bladesHeavy", name: "Hojas pesadas", count: 1 }],
    property: [{ code: "dis", name: "Desarmar", count: 1 }],
    slot: [{ code: "neck", name: "Cuello", count: 1 }],
  },
} as unknown as CodexFacets;

const card = (over: Partial<CodexItem>): CodexItem => ({
  head: { id: 5, edition: "PF1E", name: "Espada larga", alternateName: "Longsword", contentLocale: "es", availableLocales: ["es", "en"], sources: [] },
  category: "WEAPON",
  subtype: { code: "martial", name: "Marcial" },
  priceCp: 1500,
  weight: 4,
  handling: { code: "1h", name: "A una mano" },
  damageSmall: "1d6",
  damageMedium: "1d8",
  critRange: 19,
  critMult: 2,
  rangeFt: null,
  armorType: null,
  armorBonus: null,
  maxDex: null,
  armorCheckPenalty: null,
  spellFailure: null,
  slot: null,
  casterLevel: null,
  auraSchool: null,
  damageTypes: [{ code: "slashing", name: "Cortante" }],
  weaponGroups: [{ code: "bladesHeavy", name: "Hojas pesadas" }],
  properties: [],
  ...over,
});

const response = (c: CodexItem): ItemResponse => ({ item: c, description: null, sourceText: null, extra: { tables: [] }, homebrew: true, ownerId: 1 });

const open = (props: Partial<Parameters<typeof ItemFormModal>[0]> = {}) =>
  renderWithIntl(<ItemFormModal open onClose={() => {}} scopeNote="Casero" onSaved={() => {}} {...props} />);

describe("formulario de objeto casero", () => {
  beforeEach(() => {
    vi.mocked(getCodexFacets).mockResolvedValue(facets);
    vi.mocked(createItem).mockReset();
    vi.mocked(getItem).mockReset();
    vi.mocked(getItemTranslations).mockReset();
  });

  it("OC-01: un arma muestra sus campos; equipo, solo precio y peso", async () => {
    const user = userEvent.setup();
    open();
    expect(await screen.findByLabelText("Daño (M)")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Hojas pesadas" })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Categoría/), "GEAR");
    expect(screen.queryByLabelText("Daño (M)")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Coste")).toBeInTheDocument();
    expect(screen.getByLabelText("Peso")).toBeInTheDocument();
  });

  it("OC-02: valida el nombre, el daño y los rangos antes de enviar", async () => {
    const user = userEvent.setup();
    open();
    await user.type(await screen.findByLabelText("Daño (M)"), "1d8+2");
    await user.type(screen.getByLabelText("Amenaza de crítico desde"), "21");
    await user.click(screen.getByRole("button", { name: "Crear objeto" }));
    expect(await screen.findByText("Ingresá el nombre.")).toBeInTheDocument();
    expect(screen.getByText("Usá dados o un número, como 1d8, 2d4, 1 o 1d8/1d6.")).toBeInTheDocument();
    expect(screen.getByText("Ingresá un número de 2 a 20.")).toBeInTheDocument();
    expect(createItem).not.toHaveBeenCalled();
  });

  it("OC-03: envía el precio en mc y solo los campos de la categoría", async () => {
    const user = userEvent.setup();
    vi.mocked(createItem).mockResolvedValue(response(card({})));
    open();
    await user.type(await screen.findByLabelText(/Nombre/), "Hoja de ensayo");
    await user.type(screen.getByLabelText("Coste"), "15,5");
    await user.type(screen.getByLabelText("Daño (M)"), "1d8/1d6");
    await user.click(screen.getByRole("checkbox", { name: "Cortante" }));
    await user.click(screen.getByRole("button", { name: "Crear objeto" }));
    await waitFor(() => expect(createItem).toHaveBeenCalled());
    const req = vi.mocked(createItem).mock.calls[0][0];
    expect(req).toMatchObject({
      edition: "PF1E",
      category: "WEAPON",
      priceCp: 1550,
      damageMedium: "1d8/1d6",
      damageTypes: ["slashing"],
      armorBonus: null,
      translations: { es: { name: "Hoja de ensayo", description: null } },
    });
    expect(req.translations.en).toBeUndefined();
  });

  it("OC-05: un objeto maravilloso pide ranura, nivel de lanzador (1-20) y aura, y no campos de arma", async () => {
    const user = userEvent.setup();
    vi.mocked(createItem).mockResolvedValue(response(card({})));
    open();
    await user.selectOptions(await screen.findByLabelText(/Categoría/), "MAGIC");
    expect(screen.queryByLabelText("Daño (M)")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/Nombre/), "Amuleto de ensayo");
    await user.selectOptions(screen.getByLabelText("Tipo"), "wondrous");
    await user.selectOptions(screen.getByLabelText("Ranura"), "neck");
    await user.selectOptions(screen.getByLabelText("Aura"), "ABJURATION");
    await user.type(screen.getByLabelText("Nivel de lanzador"), "21");
    await user.click(screen.getByRole("button", { name: "Crear objeto" }));
    expect(await screen.findByText("Ingresá un número de 1 a 20.")).toBeInTheDocument();
    expect(createItem).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText("Nivel de lanzador"));
    await user.type(screen.getByLabelText("Nivel de lanzador"), "5");
    await user.click(screen.getByRole("button", { name: "Crear objeto" }));
    await waitFor(() => expect(createItem).toHaveBeenCalled());
    expect(vi.mocked(createItem).mock.calls[0][0]).toMatchObject({
      category: "MAGIC",
      subtype: "wondrous",
      slot: "neck",
      casterLevel: 5,
      charges: null,
      auraSchool: "ABJURATION",
      damageMedium: null,
      armorBonus: null,
    });
  });

  it("OC-06: varita con cargas (1-50), anillo en su ranura y poción sin ranura ni cargas", async () => {
    const user = userEvent.setup();
    vi.mocked(createItem).mockResolvedValue(response(card({})));
    open();
    await user.selectOptions(await screen.findByLabelText(/Categoría/), "MAGIC");
    const type = screen.getByLabelText("Tipo");
    expect([...type.querySelectorAll("option")].map((o) => o.textContent)).toEqual([
      "Sin especificar", "Poción", "Anillo", "Cetro", "Pergamino", "Bastón", "Varita", "Objeto maravilloso",
    ]);
    await user.selectOptions(type, "ring");
    expect(screen.queryByLabelText("Ranura")).not.toBeInTheDocument();
    expect(screen.getByText("Se lleva en la ranura de anillo.")).toBeInTheDocument();
    await user.selectOptions(type, "potion");
    expect(screen.queryByLabelText("Cargas")).not.toBeInTheDocument();
    await user.selectOptions(type, "wand");
    await user.type(screen.getByLabelText(/Nombre/), "Varita de ensayo");
    await user.type(screen.getByLabelText("Cargas"), "51");
    await user.click(screen.getByRole("button", { name: "Crear objeto" }));
    expect(await screen.findByText("Ingresá un número de 1 a 50.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Cargas"));
    await user.type(screen.getByLabelText("Cargas"), "50");
    await user.click(screen.getByRole("button", { name: "Crear objeto" }));
    await waitFor(() => expect(createItem).toHaveBeenCalled());
    expect(vi.mocked(createItem).mock.calls[0][0]).toMatchObject({ category: "MAGIC", subtype: "wand", charges: 50, slot: null });
  });

  it("OC-04: duplicar arranca con los datos y los textos del original y crea uno nuevo", async () => {
    const user = userEvent.setup();
    vi.mocked(getItem).mockResolvedValue(response(card({})));
    vi.mocked(getItemTranslations).mockResolvedValue({ es: { name: "Espada larga", description: "Una hoja recta." }, en: { name: "Longsword", description: null } });
    vi.mocked(createItem).mockResolvedValue(response(card({})));
    open({ duplicateFrom: 5 });
    expect(await screen.findByRole("dialog", { name: "Duplicar «Espada larga»" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText(/Nombre/)).toHaveValue("Espada larga"));
    expect(screen.getByLabelText("Coste")).toHaveValue("15");
    expect(screen.getByLabelText("Amenaza de crítico desde")).toHaveValue("19");
    expect(screen.getByRole("checkbox", { name: "Hojas pesadas" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Crear objeto" }));
    await waitFor(() => expect(createItem).toHaveBeenCalled());
    expect(vi.mocked(createItem).mock.calls[0][0]).toMatchObject({
      priceCp: 1500,
      critRange: 19,
      weaponGroups: ["bladesHeavy"],
      translations: { es: { name: "Espada larga" }, en: { name: "Longsword" } },
    });
  });
});
