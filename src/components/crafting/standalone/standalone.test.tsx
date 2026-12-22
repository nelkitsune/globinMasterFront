import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/craftingStandaloneApi", () => ({
  listPersonalProfiles: vi.fn(),
  createPersonalProfile: vi.fn(),
  updatePersonalProfile: vi.fn(),
  deletePersonalProfile: vi.fn(),
  calculateWithProfile: vi.fn(),
  listDesigns: vi.fn(),
  getDesign: vi.fn(),
  createDesign: vi.fn(),
  updateDesign: vi.fn(),
  deleteDesign: vi.fn(),
}));
vi.mock("@/api/craftingApi", () => ({
  listCraftingRules: vi.fn().mockResolvedValue([]),
  getMundaneOptions: vi.fn().mockReturnValue(new Promise(() => {})),
  getMagicOptions: vi.fn().mockReturnValue(new Promise(() => {})),
  calculateMundane: vi.fn(),
  calculateMagic: vi.fn(),
}));

import {
  calculateWithProfile,
  createDesign,
  getDesign,
  listPersonalProfiles,
  updateDesign,
} from "@/api/craftingStandaloneApi";
import { EXPORT_FORMAT } from "@/lib/crafting/share";
import { useAuthStore } from "@/store/useAuthStore";
import { renderWithIntl } from "@/test/render";
import type { MundaneCraftRequest } from "@/types/crafting";
import type { CampaignCalculation } from "@/types/craftingCampaign";
import type { CraftOutcome, DesignDetail, DesignSummary, PersonalProfile } from "@/types/craftingStandalone";
import { CraftingTool } from "../CraftingTool";
import { DesignList } from "./DesignList";
import { DesignView } from "./DesignView";
import { ResultActions } from "./ResultActions";
import { SaveDesignDialog } from "./SaveDesignDialog";

/** DZ-01..07: guardar, abrir, importar y compartir diseños sin campaña (Etapa 7). */

const request = { edition: "PF1E", itemId: 7, checkBonus: 10 } as unknown as MundaneCraftRequest;
const outcome: CraftOutcome = {
  kind: "MUNDANE",
  request,
  draft: { wizard: "mundane", form: { source: "item" } as never },
  suggestedName: "Espada larga",
  rules: [],
};
const user = { id: 1, username: "ana", email: "ana@example.com", role: "USER" as const };
const profile: PersonalProfile = {
  id: 9, name: "Herrera", data: { skillBonuses: { "craft.weapons": 12 } }, feats: [], spells: [], version: 0,
  createdAt: "2026-12-21T10:00:00Z", updatedAt: null,
};
const calc = (profileUsed: boolean, text: string): CampaignCalculation => ({
  kind: "MUNDANE", mundane: { checkBonus: profileUsed ? 12 : 10 } as never, magic: null, construction: null,
  profileUsed, profileVerified: false, charge: { num: 500, den: 1, text },
});
const summary: DesignSummary = {
  id: 33, name: "Espada larga", kind: "MUNDANE", profileId: 9, profileName: "Herrera",
  createdAt: "2026-12-21T10:00:00Z", updatedAt: null, version: 0,
};

const initial = useAuthStore.getState();
beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
  vi.mocked(listPersonalProfiles).mockResolvedValue([profile]);
  vi.mocked(calculateWithProfile).mockImplementation(async (b) => calc(Boolean(b.profileId), b.profileId ? "5 po (perfil)" : "5 po"));
});
afterEach(() => useAuthStore.setState(initial, true));

describe("acciones del resultado", () => {
  it("DZ-01: sin sesión no ofrece guardar; copiar el enlace lo deja a la vista con el pedido en el fragmento", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: false, user: null });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderWithIntl(<ResultActions outcome={outcome} />);
    expect(screen.queryByRole("button", { name: "Guardar diseño" })).toBeNull();
    expect(screen.getByText("Ingresá para guardar el cálculo como diseño.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Copiar enlace" }));
    const link = (await screen.findByLabelText("Enlace para compartir")) as HTMLInputElement;
    expect(link.value).toMatch(/\/herramientas\/fabricacion\/compartido#d=[A-Za-z0-9_-]+$/);
    expect(writeText).toHaveBeenCalledWith(link.value);
    expect(screen.getByRole("button", { name: "Imprimir" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar JSON" })).toBeInTheDocument();
  });
});

describe("guardar un diseño", () => {
  it("DZ-02: elegir un perfil recalcula en el servidor y el diseño se guarda con el pedido, el borrador y el perfil", async () => {
    vi.mocked(createDesign).mockResolvedValue(summary);
    const onSaved = vi.fn();
    renderWithIntl(<SaveDesignDialog open onClose={() => {}} outcome={outcome} onSaved={onSaved} />);
    expect(await screen.findByText("5 po")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre/)).toHaveValue("Espada larga");
    await userEvent.selectOptions(await screen.findByLabelText("Perfil del fabricante"), "9");
    expect(await screen.findByText("5 po (perfil)")).toBeInTheDocument();
    expect(screen.getByText("Con tu perfil")).toBeInTheDocument();
    expect(calculateWithProfile).toHaveBeenLastCalledWith({ kind: "MUNDANE", mundane: request, magic: undefined, profileId: 9 });
    await userEvent.type(screen.getByLabelText("Nota"), "Para la sesión 3");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(summary, "Para la sesión 3"));
    expect(createDesign).toHaveBeenCalledWith({
      name: "Espada larga", note: "Para la sesión 3", kind: "MUNDANE", mundane: request, magic: undefined,
      draft: outcome.draft, profileId: 9,
    });
  });

  it("DZ-03: sin nombre no guarda; editando, «Guardar cambios» manda la versión y «Guardar como nuevo» crea otro", async () => {
    vi.mocked(updateDesign).mockResolvedValue({ ...summary, version: 1 });
    vi.mocked(createDesign).mockResolvedValue({ ...summary, id: 34 });
    const editing = { id: 33, version: 0, name: "Espada larga", note: null, profileId: null };
    renderWithIntl(<SaveDesignDialog open onClose={() => {}} outcome={outcome} editing={editing} onSaved={() => {}} />);
    const name = screen.getByLabelText(/Nombre/);
    await userEvent.clear(name);
    await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByText("Escribí un nombre.")).toBeInTheDocument();
    expect(updateDesign).not.toHaveBeenCalled();
    await userEvent.type(name, "Espada nueva");
    await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(updateDesign).toHaveBeenCalledWith(33, expect.objectContaining({ name: "Espada nueva", version: 0 })));
    await userEvent.click(screen.getByRole("button", { name: "Guardar como nuevo" }));
    await waitFor(() => expect(createDesign).toHaveBeenCalledWith(expect.not.objectContaining({ version: expect.anything() })));
  });
});

describe("lista y ficha", () => {
  const asyncOf = <T,>(data: T) => ({ data, loading: false, error: null, status: undefined, reload: vi.fn(), setData: vi.fn() });

  it("DZ-04: la lista abre un diseño; importar un JSON válido abre el guardado con su nombre", async () => {
    const onOpen = vi.fn();
    renderWithIntl(<DesignList designs={asyncOf([summary])} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: /Espada larga/ }));
    expect(onOpen).toHaveBeenCalledWith(33);
    const file = new File([JSON.stringify({ format: EXPORT_FORMAT, v: 1, edition: "PF1E", kind: "MUNDANE", request, name: "Importada", note: null, draft: null })],
      "d.json", { type: "application/json" });
    await userEvent.upload(document.querySelector("input[type=file]") as HTMLInputElement, file);
    expect(await screen.findByRole("dialog", { name: "Guardar diseño" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre/)).toHaveValue("Importada");
  });

  it("DZ-05: la lista vacía invita a guardar", () => {
    renderWithIntl(<DesignList designs={asyncOf([])} onOpen={() => {}} />);
    expect(screen.getByText("Todavía no guardaste diseños")).toBeInTheDocument();
  });

  it("DZ-06: un diseño que ya no se calcula muestra el motivo; con borrador se puede editar en el asistente", async () => {
    const detail: DesignDetail = {
      design: summary, note: "Nota de prueba", request, draft: outcome.draft, calculation: null,
      calculationError: "El objeto ya no existe.",
    };
    vi.mocked(getDesign).mockResolvedValue(detail);
    const onEdit = vi.fn();
    renderWithIntl(<DesignView id={33} onBack={() => {}} onEdit={onEdit} onChanged={() => {}} onOpen={() => {}} />);
    expect(await screen.findByRole("heading", { name: "Espada larga", level: 2 })).toBeInTheDocument();
    expect(screen.getByText("Este diseño ya no se puede calcular")).toBeInTheDocument();
    expect(screen.getByText("El objeto ya no existe.")).toBeInTheDocument();
    expect(screen.getByText("Perfil: Herrera")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Editar en el asistente" }));
    expect(onEdit).toHaveBeenCalledWith(outcome.draft, { id: 33, version: 0, name: "Espada larga", note: "Nota de prueba", profileId: 9 });
  });

  it("DZ-07: sin sesión, las pestañas de diseños y perfiles invitan a ingresar; en una campaña no aparecen", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: false, user: null });
    const { unmount } = renderWithIntl(<CraftingTool campaignId={null} />);
    await userEvent.click(screen.getByRole("tab", { name: "Diseños" }));
    expect(screen.getByRole("link", { name: "Ingresar" })).toHaveAttribute("href", "/login");
    unmount();
    renderWithIntl(<CraftingTool campaignId={5} />);
    expect(screen.queryByRole("tab", { name: "Diseños" })).toBeNull();
    expect(screen.queryByRole("tab", { name: "Perfiles" })).toBeNull();
  });
});
