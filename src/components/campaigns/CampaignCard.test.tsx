import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithIntl } from "@/test/render";
import type { Campaign } from "@/api/campaignsApi";
import { CampaignCard } from "./CampaignCard";

/** CC-01..02 (revisión de UX, Etapa 3): tarjeta de campaña. */

const base: Campaign = { id: 7, name: "Bosque Hondo", active: true, ownerId: 1, membersCount: 3 };

describe("CampaignCard", () => {
  it("CC-01: sin portada no hay bloque de portada y va el emblema; con portada, la imagen", () => {
    const { container, unmount } = renderWithIntl(<CampaignCard c={base} isOwner />);
    expect(container.querySelector("[data-card-cover]")).toBeNull();
    expect(container.querySelector("[data-card-emblem]")).not.toBeNull();
    unmount();
    const withImage = renderWithIntl(<CampaignCard c={{ ...base, imageUrl: "/media/campaign/x" }} isOwner />);
    expect(withImage.container.querySelector("[data-card-cover]")).not.toBeNull();
    expect(withImage.container.querySelector("[data-card-emblem]")).toBeNull();
  });

  it("CC-02: un solo enlace (el nombre) a la campaña, participantes como texto y la fecha de apertura", () => {
    renderWithIntl(<CampaignCard c={{ ...base, lastOpenedAt: "2026-12-20T10:00:00Z" }} isOwner={false} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/campanas/7");
    expect(links[0]).toHaveTextContent("Bosque Hondo");
    expect(screen.getByText("3 participantes")).toBeInTheDocument();
    expect(screen.getByText(/Abierta el 20 dic/)).toBeInTheDocument();
  });
});
