import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/characterSheetApi", () => ({
  addAttribute: vi.fn(),
  updateAttribute: vi.fn(),
  deleteAttribute: vi.fn(),
  listNotes: vi.fn(),
  addNote: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
}));

import { addNote, listNotes } from "@/api/characterSheetApi";
import type { CharacterAttribute, CharacterNote } from "@/types/characters";
import { renderWithIntl } from "@/test/render";
import { AttributesPanel } from "./AttributesPanel";
import { NotesPanel } from "./NotesPanel";

const attr = (over: Partial<CharacterAttribute>): CharacterAttribute => ({
  id: 1, name: "CA", value: "18", valueType: "NUMBER", displayOrder: 0, dmOnly: false, scope: "CHARACTER", canEdit: false, ...over,
});
const note = (over: Partial<CharacterNote>): CharacterNote => ({
  id: 1, title: "Pista", content: "El tabernero miente", visibility: "SHARED", authorUserId: 2, authorUsername: "mago",
  createdAt: "2026-12-08T10:00:00Z", updatedAt: "2026-12-08T10:00:00Z", canEdit: false, canDelete: false, ...over,
});

// CS-F1..F4 (Etapa 3 de la reforma)
describe("ficha del personaje", () => {
  beforeEach(() => {
    vi.mocked(listNotes).mockReset();
    vi.mocked(addNote).mockReset();
  });

  it("CS-F1: muestra los atributos con su tipo y marca los secretos; sin permiso no hay botones", () => {
    renderWithIntl(
      <AttributesPanel campaignId={1} characterId={2} canEdit={false} viewerIsDm={false} readOnly={false} onChange={() => {}}
        attributes={[attr({}), attr({ id: 2, name: "Valiente", value: "true", valueType: "BOOLEAN" }), attr({ id: 3, name: "Maldición", value: "Licántropo", valueType: "TEXT", dmOnly: true, scope: "CAMPAIGN" })]} />
    );
    const list = screen.getByRole("list", { name: "Atributos" });
    expect(within(list).getByText("18")).toBeInTheDocument();
    expect(within(list).getByText("Sí")).toBeInTheDocument();
    expect(within(list).getByText("Solo director")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Agregar atributo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
  });

  it("CS-F2: con la campaña archivada no se agregan atributos aunque se pueda editar", () => {
    renderWithIntl(<AttributesPanel campaignId={1} characterId={2} canEdit viewerIsDm readOnly attributes={[]} onChange={() => {}} />);
    expect(screen.queryByRole("button", { name: "Agregar atributo" })).not.toBeInTheDocument();
  });

  it("CS-F3: el director solo puede elegir las visibilidades que le corresponden", async () => {
    vi.mocked(listNotes).mockResolvedValue([note({ canDelete: true })]);
    renderWithIntl(<NotesPanel campaignId={1} characterId={2} viewerIsDm characterHasPlayer readOnly={false} />);
    expect(await screen.findByText("El tabernero miente")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Borrar la nota Pista" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar la nota Pista" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Nueva nota" }));
    const select = within(screen.getByRole("dialog")).getByRole("combobox", { name: "Quién la lee" });
    const options = within(select).getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Solo el director", "Toda la mesa", "Jugador y director"]);
  });

  it("CS-F4: un jugador escribe una nota personal por defecto y se suma arriba de la lista", async () => {
    vi.mocked(listNotes).mockResolvedValue([note({})]);
    vi.mocked(addNote).mockResolvedValue(note({ id: 9, title: "Mi secreto", content: "Soy el heredero", visibility: "PERSONAL", canEdit: true, canDelete: true }));
    renderWithIntl(<NotesPanel campaignId={1} characterId={2} viewerIsDm={false} characterHasPlayer readOnly={false} />);
    await screen.findByText("Pista");
    await userEvent.click(screen.getByRole("button", { name: "Nueva nota" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByRole("textbox", { name: "Título" }), "Mi secreto");
    await userEvent.type(within(dialog).getByRole("textbox", { name: "Contenido" }), "Soy el heredero");
    await userEvent.click(within(dialog).getByRole("button", { name: "Guardar nota" }));
    expect(addNote).toHaveBeenCalledWith(1, 2, { title: "Mi secreto", content: "Soy el heredero", visibility: "PERSONAL" });
    const items = await screen.findAllByRole("article");
    expect(items[0]).toHaveTextContent("Mi secreto");
    expect(items[0]).toHaveTextContent("Solo yo");
  });
});
