import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

/** CQ-01..03: el estado del Codex se lee de la URL y se escribe con history.replaceState (sin el router). */

let search = new URLSearchParams();
vi.mock("next/navigation", () => ({
  usePathname: () => "/biblioteca/pf1/conjuros",
  useSearchParams: () => search,
  useRouter: () => {
    throw new Error("useCodexQuery no tiene que usar el router: pediría la página al servidor");
  },
}));

import { useCodexQuery } from "./useCodexQuery";

describe("useCodexQuery", () => {
  const replaceState = vi.spyOn(window.history, "replaceState").mockImplementation(() => {});
  beforeEach(() => replaceState.mockClear());
  afterEach(() => {
    search = new URLSearchParams();
  });

  it("CQ-01: lee el estado de la URL", () => {
    search = new URLSearchParams("clase=WIZARD,CLERIC&q=bola");
    const { result } = renderHook(() => useCodexQuery());
    expect(result.current.state).toEqual({ clase: ["WIZARD", "CLERIC"], q: ["bola"] });
  });

  it("CQ-02: un cambio escribe la URL canónica y vuelve a la página 1", () => {
    search = new URLSearchParams("pagina=3&escuela=EVOCATION");
    const { result } = renderHook(() => useCodexQuery());
    act(() => result.current.set("clase", ["WIZARD", "CLERIC"]));
    expect(replaceState).toHaveBeenCalledWith(null, "", "/biblioteca/pf1/conjuros?clase=CLERIC%2CWIZARD&escuela=EVOCATION");
  });

  it("CQ-03: limpiar todo deja la ruta sin query; varias claves a la vez", () => {
    search = new URLSearchParams("descriptor=FIRE&descmodo=todos&q=x");
    const { result } = renderHook(() => useCodexQuery());
    act(() => result.current.setMany({ descriptor: [], descmodo: [] }));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/biblioteca/pf1/conjuros?q=x");
    act(() => result.current.replace({}));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/biblioteca/pf1/conjuros");
  });
});
