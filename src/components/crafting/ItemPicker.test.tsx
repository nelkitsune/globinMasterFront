import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/craftingApi", () => ({ listMundaneItems: vi.fn() }));
vi.mock("@/api/codexApi", () => ({ searchCodex: vi.fn() }));

import { listMundaneItems } from "@/api/craftingApi";
import { renderWithIntl } from "@/test/render";
import type { CodexItem } from "@/types/codex";
import type { CatalogGroup, MundaneCatalog } from "@/types/crafting";
import { ItemPicker } from "./ItemPicker";

/** EX-01..05: la lista de objetos mundanos para explorar (grupos, subgrupos, paginación, nombre y elección). */

const item = (id: number, name: string, category = "GEAR"): CodexItem => ({
  head: { id, name }, category, subtype: null, priceCp: 1000, weight: 1, handling: null,
  damageSmall: null, damageMedium: null, critRange: null, critMult: null, rangeFt: null, armorType: null, armorBonus: null,
  maxDex: null, armorCheckPenalty: null, spellFailure: null, slot: null, casterLevel: null, auraSchool: null,
  damageTypes: [], weaponGroups: [], properties: [],
} as unknown as CodexItem);

const groups: CatalogGroup[] = [
  { code: "WEAPONS", name: "Armas", count: 0, subs: [] },
  { code: "ARMOR", name: "Armaduras y escudos", count: 2, subs: [
    { code: "light", name: "Armaduras ligeras", count: 1 }, { code: "shields", name: "Escudos", count: 1 },
  ] },
  { code: "ALCHEMY", name: "Alquimia", count: 2, subs: [] },
];

const page = (items: CodexItem[], total: number, over: Partial<MundaneCatalog> = {}): MundaneCatalog => ({
  items, total, page: 0, size: 20, all: 4, groups, ...over,
});

const last = () => vi.mocked(listMundaneItems).mock.calls.at(-1)?.[0];

beforeEach(() => {
  vi.mocked(listMundaneItems).mockReset();
});

describe("ItemPicker browse", () => {
  it("EX-01: sin escribir nada muestra la lista y los grupos con objetos", async () => {
    vi.mocked(listMundaneItems).mockResolvedValue(page([item(1, "Ácido"), item(2, "Cuero")], 4));
    renderWithIntl(<ItemPicker browse value={null} locale="es" onChange={() => {}} />);
    expect(await screen.findByRole("radio", { name: /Ácido/ })).toBeInTheDocument();
    expect(last()).toMatchObject({ page: 0, size: 20 });
    expect(last()?.group).toBeUndefined();
    expect(screen.getByText("4 objetos")).toBeInTheDocument();
    const all = screen.getByRole("button", { name: /Todo/ });
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Alquimia/ })).toHaveAttribute("aria-pressed", "false");
    // Un grupo sin objetos no se ofrece.
    expect(screen.queryByRole("button", { name: /^Armas/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Tipo")).not.toBeInTheDocument();
  });

  it("EX-02: el grupo y el subgrupo van en el pedido; cambiar de grupo borra el subgrupo", async () => {
    const user = userEvent.setup();
    vi.mocked(listMundaneItems).mockResolvedValue(page([item(1, "Ácido")], 4));
    renderWithIntl(<ItemPicker browse value={null} locale="es" onChange={() => {}} />);
    await user.click(await screen.findByRole("button", { name: /Armaduras y escudos/ }));
    await waitFor(() => expect(last()).toMatchObject({ group: "ARMOR", page: 0 }));
    expect(screen.getByRole("button", { name: /Armaduras y escudos/ })).toHaveAttribute("aria-pressed", "true");
    await user.selectOptions(screen.getByLabelText("Tipo"), "shields");
    await waitFor(() => expect(last()).toMatchObject({ group: "ARMOR", sub: "shields" }));
    expect(screen.getByRole("option", { name: "Escudos (1)" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Alquimia/ }));
    await waitFor(() => expect(last()).toMatchObject({ group: "ALCHEMY" }));
    expect(last()?.sub).toBeUndefined();
    expect(screen.queryByLabelText("Tipo")).not.toBeInTheDocument();
  });

  it("EX-03: la paginación pide la página siguiente y la anterior, y reemplaza la lista", async () => {
    const user = userEvent.setup();
    const first = Array.from({ length: 20 }, (_, i) => item(i + 1, `Objeto ${String(i + 1).padStart(2, "0")}`));
    vi.mocked(listMundaneItems)
      .mockResolvedValueOnce(page(first, 25))
      .mockResolvedValueOnce(page([item(21, "Zapatos")], 25, { page: 1 }))
      .mockResolvedValueOnce(page(first, 25));
    renderWithIntl(<ItemPicker browse value={null} locale="es" onChange={() => {}} />);
    const nav = await screen.findByRole("navigation", { name: /Paginación/i });
    expect(nav).toHaveTextContent(/1\s*de\s*2/);
    expect(screen.getByRole("button", { name: /Página anterior/i })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /Página siguiente/i }));
    expect(await screen.findByRole("radio", { name: /Zapatos/ })).toBeInTheDocument();
    expect(last()).toMatchObject({ page: 1 });
    expect(screen.getAllByRole("radio")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Página siguiente/i })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /Página anterior/i }));
    expect(await screen.findByRole("radio", { name: /Objeto 01/ })).toBeInTheDocument();
    expect(last()).toMatchObject({ page: 0 });
  });

  it("EX-05: con una sola página no hay paginación", async () => {
    vi.mocked(listMundaneItems).mockResolvedValue(page([item(1, "Ácido")], 1));
    renderWithIntl(<ItemPicker browse value={null} locale="es" onChange={() => {}} />);
    await screen.findByRole("radio", { name: /Ácido/ });
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("EX-04: el nombre filtra la lista y elegir un objeto lo devuelve", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    vi.mocked(listMundaneItems).mockResolvedValue(page([item(1, "Ácido"), item(2, "Cuero")], 2));
    renderWithIntl(<ItemPicker browse value={null} locale="es" onChange={onChange} />);
    await screen.findByRole("radio", { name: /Ácido/ });
    vi.mocked(listMundaneItems).mockResolvedValue(page([item(2, "Cuero")], 1, { all: 1 }));
    await user.type(screen.getByRole("searchbox"), "cue");
    await waitFor(() => expect(last()).toMatchObject({ q: "cue", page: 0 }));
    await waitFor(() => expect(screen.queryByRole("radio", { name: /Ácido/ })).not.toBeInTheDocument());
    await user.click(screen.getByRole("radio", { name: /Cuero/ }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ head: { id: 2, name: "Cuero" } }));
  });
});
