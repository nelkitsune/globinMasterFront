import { afterEach, describe, expect, it, vi } from "vitest";
import { adPlacementFor, adsClient, adsEnabled, adsPublisherId, adSlot } from "./config";

afterEach(() => vi.unstubAllEnvs());

// AD-01
describe("adPlacementFor", () => {
  it.each([
    ["/biblioteca/pathfinder/conjuros", "", "compendium"],
    ["/biblioteca/pathfinder/conjuros/885", "", "compendium"],
    ["/biblioteca/pathfinder/conjuros/clase/3", "", "compendium"],
    ["/biblioteca/pathfinder/dotes", "?page=2", "compendium"],
    ["/biblioteca/pathfinder/reglas/12", "", "compendium"],
    ["/herramientas/iniciativa", "", "tools"],
    ["/herramientas/tiradas", "", "tools"],
  ])("%s%s lleva anuncios (%s)", (path, search, placement) => {
    expect(adPlacementFor(path, search)).toBe(placement);
  });

  it.each([
    ["/", ""],
    ["/biblioteca", ""],
    ["/biblioteca/pathfinder", ""],
    ["/biblioteca/contenido-casero", ""],
    ["/herramientas", ""],
    ["/herramientas/iniciativa", "?campana=5"],
    ["/herramientas/tiradas", "?campana=5"],
    ["/ventana/iniciativa", ""],
    ["/campanas/5", "?tab=tesoreria"],
    ["/perfil", ""],
    ["/login", ""],
    ["/register", ""],
    ["/legal/privacidad", ""],
    ["/acerca", ""],
    ["/biblioteca/pathfinder/conjurosx", ""],
  ])("%s%s no lleva anuncios", (path, search) => {
    expect(adPlacementFor(path, search)).toBeNull();
  });

  it("acepta la query como URLSearchParams", () => {
    expect(adPlacementFor("/herramientas/tiradas", new URLSearchParams("campana=1"))).toBeNull();
  });
});

// AD-02
describe("configuración", () => {
  it("sin variables, los anuncios están apagados", () => {
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT", "");
    expect(adsEnabled()).toBe(false);
    expect(adsPublisherId()).toBe("");
  });

  it("un ID de cliente inválido también los apaga", () => {
    for (const bad of ["pub-1234567890123456", "ca-pub-12", "ca-pub-123456789012345a", " "]) {
      vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT", bad);
      expect(adsClient(), bad).toBe("");
    }
  });

  it("con un ID válido da el cliente, el editor de ads.txt y los bloques", () => {
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT", " ca-pub-1234567890123456 ");
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM", "1111111111");
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_SLOT_TOOLS", "x");
    expect(adsClient()).toBe("ca-pub-1234567890123456");
    expect(adsPublisherId()).toBe("pub-1234567890123456");
    expect(adSlot("compendium")).toBe("1111111111");
    expect(adSlot("tools")).toBe("");
  });
});
