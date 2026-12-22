import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/api/diceApi", () => ({ rollGeneral: vi.fn() }));

import { rollGeneral } from "@/api/diceApi";
import { renderWithIntl } from "@/test/render";
import type { DiceRoll } from "@/types/dice";
import { RollD20Button } from "./RollD20Button";

/** LT-03..04: botón «Tirar d20» de los asistentes de fabricación (mejoras, Etapa A). */

const roll = (total: number): DiceRoll => ({
  id: null, campaignId: null, kind: "GENERAL", visibility: "PUBLIC", label: "Fabricación", baseFormula: "1d20",
  attributeName: null, encounterRound: null, authorId: null, authorUsername: null, createdAt: "2026-12-22T00:00:00Z",
  results: [{ characterId: null, targetName: null, hiddenCharacter: false, formula: "1d20", total, breakdown: [], attributeMissing: false }],
} as unknown as DiceRoll);

describe("RollD20Button", () => {
  it("LT-03: tira 1d20 en el servidor, pasa el resultado y lo anuncia", async () => {
    vi.mocked(rollGeneral).mockResolvedValue(roll(14));
    const onRolled = vi.fn();
    const user = userEvent.setup();
    renderWithIntl(<RollD20Button onRolled={onRolled} />);
    await user.click(screen.getByRole("button", { name: "Tirar d20" }));
    await waitFor(() => expect(onRolled).toHaveBeenCalledWith(14));
    expect(rollGeneral).toHaveBeenCalledWith({ formula: "1d20", label: "Fabricación" });
    expect(screen.getByText("Salió 14 (tirado por el servidor).")).toBeInTheDocument();
  });

  it("LT-04: si el servidor rechaza (429), no cambia la tirada", async () => {
    vi.mocked(rollGeneral).mockRejectedValue({ isAxiosError: true, response: { status: 429, data: {} } });
    const onRolled = vi.fn();
    const user = userEvent.setup();
    renderWithIntl(<RollD20Button onRolled={onRolled} />);
    await user.click(screen.getByRole("button", { name: "Tirar d20" }));
    await waitFor(() => expect(rollGeneral).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "Tirar d20" })).toBeEnabled());
    expect(onRolled).not.toHaveBeenCalled();
    expect(screen.queryByText(/Salió/)).not.toBeInTheDocument();
  });
});
