import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/api/campaignsApi", () => ({
  getRecentCampaigns: vi.fn(),
  getMyCampaignsFiltered: vi.fn(),
  createCampaign: vi.fn(),
  updateCampaign: vi.fn(),
  joinCampaignByCode: vi.fn(),
}));

import { getMyCampaignsFiltered, getRecentCampaigns, type Campaign } from "@/api/campaignsApi";
import { useAuthStore } from "@/store/useAuthStore";
import { renderWithIntl } from "@/test/render";
import { Dashboard } from "./Dashboard";

const initial = useAuthStore.getState();
const user = { id: 1, username: "goblin", email: "g@b.co", role: "USER" as const, user_code: null, avatar_url: null, locale: "es" as const };
const campaign = (over: Partial<Campaign>): Campaign => ({ id: 1, name: "C", active: true, ownerId: 1, membersCount: 1, ...over });

// DS-01..03 (Etapa 1 de la reforma); DS-02 reescrita y DS-04 en la revisión de UX, Etapa 3
describe("Dashboard", () => {
  beforeEach(() => {
    useAuthStore.setState(initial, true);
    vi.mocked(getRecentCampaigns).mockReset();
    vi.mocked(getMyCampaignsFiltered).mockReset();
  });

  it("DS-01: sin sesión muestra la portada", () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: false, user: null });
    renderWithIntl(<Dashboard fallback={<p>portada</p>} />);
    expect(screen.getByText("portada")).toBeInTheDocument();
    expect(getRecentCampaigns).not.toHaveBeenCalled();
  });

  it("DS-02: una sola lista «Tus campañas»: primero las abiertas hace menos, sin archivadas ni repetidas", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
    vi.mocked(getRecentCampaigns).mockResolvedValue([
      campaign({ id: 4, name: "Torre del Eco", lastOpenedAt: "2026-12-20T10:00:00Z" }),
      campaign({ id: 2, name: "La Tumba", lastOpenedAt: "2026-12-07T10:00:00Z", active: false }),
    ]);
    vi.mocked(getMyCampaignsFiltered).mockResolvedValue([campaign({ id: 3, name: "Bosque Hondo" }), campaign({ id: 4, name: "Torre del Eco" })]);
    renderWithIntl(<Dashboard fallback={null} />);

    expect(screen.getByRole("heading", { level: 1, name: "Hola, goblin" })).toBeInTheDocument();
    const list = screen.getByRole("region", { name: "Tus campañas" });
    const first = await within(list).findByRole("link", { name: "Torre del Eco" });
    expect(first).toHaveAttribute("href", "/campanas/4");
    const names = within(list).getAllByRole("link").map((a) => a.textContent).filter((n) => n !== "Ver todas");
    expect(names).toEqual(["Torre del Eco", "Bosque Hondo"]);
    expect(within(list).queryByText("La Tumba")).not.toBeInTheDocument();
    expect(within(list).getByText(/Abierta el/)).toBeInTheDocument();

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(["Tus campañas", "Herramientas de la mesa"]);
    expect(getMyCampaignsFiltered).toHaveBeenCalledWith("active");
  });

  it("DS-03: sin campañas invita a crear o unirse", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
    vi.mocked(getRecentCampaigns).mockResolvedValue([]);
    vi.mocked(getMyCampaignsFiltered).mockResolvedValue([]);
    renderWithIntl(<Dashboard fallback={null} />);
    expect(await screen.findByText("No tenés campañas activas")).toBeInTheDocument();
  });

  it("DS-04: con más de seis activas muestra seis y «Ver todas»", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
    vi.mocked(getRecentCampaigns).mockResolvedValue([]);
    vi.mocked(getMyCampaignsFiltered).mockResolvedValue(Array.from({ length: 8 }, (_, i) => campaign({ id: i + 1, name: `Mesa ${i + 1}` })));
    renderWithIntl(<Dashboard fallback={null} />);
    const list = screen.getByRole("region", { name: "Tus campañas" });
    expect(await within(list).findByRole("link", { name: "Mesa 6" })).toBeInTheDocument();
    expect(within(list).queryByRole("link", { name: "Mesa 7" })).not.toBeInTheDocument();
    expect(within(list).getByRole("link", { name: /Ver todas/ })).toHaveAttribute("href", "/campanas");
  });
});
