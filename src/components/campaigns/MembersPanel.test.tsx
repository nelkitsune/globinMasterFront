import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/campaignsApi", () => ({ removeMemberFromCampaign: vi.fn(), transferCampaignOwnership: vi.fn() }));

import { renderWithIntl } from "@/test/render";
import { MembersPanel } from "./MembersPanel";

/** DA-01 (revisión de UX, Etapa 5): las acciones sobre un participante dicen qué hacen. */
describe("MembersPanel", () => {
  it("DA-01: «Ceder la dirección» y «Quitar» con texto visible, nombre completo y confirmación", () => {
    renderWithIntl(
      <MembersPanel
        campaignId={5}
        isOwner
        currentUserId={1}
        onChanged={() => {}}
        members={[
          { id: 1, userId: 1, username: "director", role: "OWNER" },
          { id: 2, userId: 2, username: "brisa", role: "PLAYER" },
        ]}
      />
    );
    const remove = screen.getByRole("button", { name: "Quitar a brisa de la campaña" });
    expect(remove).toHaveTextContent("Quitar");
    const transfer = screen.getByRole("button", { name: "Ceder la dirección a brisa" });
    expect(transfer).toHaveTextContent("Ceder la dirección");
    fireEvent.click(remove);
    expect(screen.getByRole("dialog", { name: "¿Quitar a brisa?" })).toBeInTheDocument();
  });
});
