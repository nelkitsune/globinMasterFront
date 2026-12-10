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

// DS-01..03 (Etapa 1 de la reforma)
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

  it("DS-02: muestra las recientes y las activas, con campañas primero y herramientas después", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
    vi.mocked(getRecentCampaigns).mockResolvedValue([campaign({ id: 2, name: "La Tumba", lastOpenedAt: "2026-12-07T10:00:00Z", active: false })]);
    vi.mocked(getMyCampaignsFiltered).mockResolvedValue([campaign({ id: 3, name: "Runelords" })]);
    renderWithIntl(<Dashboard fallback={null} />);

    expect(screen.getByRole("heading", { level: 1, name: "Hola, goblin" })).toBeInTheDocument();
    const recent = screen.getByRole("region", { name: "Seguí donde quedaste" });
    const link = await within(recent).findByRole("link", { name: /La Tumba/ });
    expect(link).toHaveAttribute("href", "/campanas/2");
    expect(within(recent).getByText("Archivada")).toBeInTheDocument();
    const active = screen.getByRole("region", { name: "Campañas activas" });
    expect(await within(active).findByRole("link", { name: "Runelords" })).toHaveAttribute("href", "/campanas/3");
    expect(within(active).getByRole("link", { name: "Participantes de Runelords" })).toHaveAttribute("href", "/campanas/3?tab=jugadores");

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(["Seguí donde quedaste", "Campañas activas", "Herramientas de la mesa"]);
    expect(getMyCampaignsFiltered).toHaveBeenCalledWith("active");
  });

  it("DS-03: sin campañas invita a crear o unirse", async () => {
    useAuthStore.setState({ hydrated: true, isAuthenticated: true, user });
    vi.mocked(getRecentCampaigns).mockResolvedValue([]);
    vi.mocked(getMyCampaignsFiltered).mockResolvedValue([]);
    renderWithIntl(<Dashboard fallback={null} />);
    expect(await screen.findByText("No tenés campañas activas")).toBeInTheDocument();
    expect(screen.getByText(/Cuando abras una campaña/)).toBeInTheDocument();
  });
});
