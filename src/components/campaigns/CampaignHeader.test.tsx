import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/render";
import type { Campaign } from "@/api/campaignsApi";
import { CampaignHeader } from "./CampaignHeader";

/** CH-01..04 (revisión de UX, Etapa 2): cabecera compacta de la campaña. */

const base: Campaign = { id: 5, name: "Mesa de prueba", active: true, ownerId: 1, membersCount: 2, joinCode: "GM-ABCD1234" };
const handlers = { onEdit: vi.fn(), onToggleArchive: vi.fn(), onRegenerate: vi.fn(), onLeave: vi.fn() };

describe("CampaignHeader", () => {
  it("CH-01: sin portada no hay banner y el emblema va junto al título; con portada, la imagen está", () => {
    const { container, unmount } = renderWithIntl(<CampaignHeader c={base} isOwner {...handlers} />);
    expect(screen.getByRole("heading", { level: 1, name: "Mesa de prueba" })).toBeInTheDocument();
    expect(container.querySelector("[data-campaign-banner]")).toBeNull();
    expect(container.querySelector("[data-campaign-emblem]")).not.toBeNull();
    unmount();
    const withImage = renderWithIntl(<CampaignHeader c={{ ...base, imageUrl: "/media/campaign/x" }} isOwner {...handlers} />);
    expect(withImage.container.querySelector("[data-campaign-banner]")).not.toBeNull();
    expect(withImage.container.querySelector("[data-campaign-emblem]")).toBeNull();
  });

  it("CH-02: el director ve el código y sus acciones; archivada, sin código ni Editar y con Reactivar", () => {
    const { unmount } = renderWithIntl(<CampaignHeader c={base} isOwner {...handlers} />);
    expect(screen.getByText("GM-ABCD1234")).toBeInTheDocument();
    for (const name of ["Copiar", "Código nuevo", "Editar", "Archivar"]) expect(screen.getByRole("button", { name })).toBeInTheDocument();
    unmount();
    renderWithIntl(<CampaignHeader c={{ ...base, active: false }} isOwner {...handlers} />);
    expect(screen.queryByText("GM-ABCD1234")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reactivar" })).toBeInTheDocument();
  });

  it("CH-03: el jugador ve Dejar la campaña y nada del director", () => {
    renderWithIntl(<CampaignHeader c={{ ...base, joinCode: undefined }} isOwner={false} {...handlers} />);
    expect(screen.getByRole("button", { name: "Dejar la campaña" })).toBeInTheDocument();
    for (const name of ["Copiar", "Código nuevo", "Editar", "Archivar"]) expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("CH-04: las herramientas van dentro de la cabecera (iniciativa solo para el director)", () => {
    const { unmount } = renderWithIntl(<CampaignHeader c={base} isOwner {...handlers} />);
    const header = screen.getByRole("heading", { level: 1 }).closest("header") as HTMLElement;
    const tools = within(header).getByRole("region", { name: "Herramientas de la campaña" });
    expect(within(tools).getByRole("group", { name: /Abrir Gestor de iniciativa/ })).toBeInTheDocument();
    expect(within(tools).getByRole("group", { name: /Abrir Gestor de tiradas/ })).toBeInTheDocument();
    unmount();
    renderWithIntl(<CampaignHeader c={base} isOwner={false} {...handlers} />);
    const tools2 = screen.getByRole("region", { name: "Herramientas de la campaña" });
    expect(within(tools2).queryByRole("group", { name: /Abrir Gestor de iniciativa/ })).not.toBeInTheDocument();
    expect(within(tools2).getByRole("group", { name: /Abrir Gestor de tiradas/ })).toBeInTheDocument();
  });
});
