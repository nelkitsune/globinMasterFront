import { describe, expect, it } from "vitest";
import { readLocaleCookie, writeLocaleCookie } from "./client";

// FU-05
describe("cookie de idioma", () => {
  it("sin cookie usa el lang del documento y, si no sirve, español", () => {
    document.documentElement.lang = "en";
    expect(readLocaleCookie()).toBe("en");
    document.documentElement.lang = "fr";
    expect(readLocaleCookie()).toBe("es");
  });

  it("escribe y lee la cookie", () => {
    writeLocaleCookie("en");
    expect(document.cookie).toContain("NEXT_LOCALE=en");
    expect(readLocaleCookie()).toBe("en");
  });

  it("ignora un valor inválido", () => {
    document.documentElement.lang = "";
    document.cookie = "NEXT_LOCALE=xx; path=/";
    expect(readLocaleCookie()).toBe("es");
  });
});
