import { describe, expect, it } from "vitest";
import { defaultVisibility, visibilityTone, writableVisibilities } from "./noteVisibility";

// NT-01..03 (Etapa 3 de la reforma). El backend valida lo mismo; esto solo arma el formulario.
describe("visibilidad de las notas", () => {
  it("NT-01: el director no ofrece las notas de jugadores y solo comparte con el jugador si el PJ tiene uno", () => {
    expect(writableVisibilities(true, true)).toEqual(["DM_PRIVATE", "SHARED", "PLAYER_DM"]);
    expect(writableVisibilities(true, false)).toEqual(["DM_PRIVATE", "SHARED"]);
  });

  it("NT-02: un jugador elige entre personal, toda la mesa, solo jugadores o con el director", () => {
    expect(writableVisibilities(false, true)).toEqual(["PERSONAL", "SHARED", "PLAYERS", "PLAYER_DM"]);
    expect(writableVisibilities(false, false)).not.toContain("DM_PRIVATE");
  });

  it("NT-03: por defecto se propone la opción más reservada", () => {
    expect(defaultVisibility(true)).toBe("DM_PRIVATE");
    expect(defaultVisibility(false)).toBe("PERSONAL");
    expect(visibilityTone("SHARED")).toBe("moss");
    expect(visibilityTone("PERSONAL")).toBe("blood");
  });
});
