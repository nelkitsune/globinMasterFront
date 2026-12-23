import { render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import es from "../../../messages/es.json";
import { ROUTES } from "@/lib/routes";

vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return { getTranslations: async (namespace: string) => createTranslator({ locale: "es", messages: es, namespace: namespace as "nav" }) };
});

import Footer from "./Footer";

/** FT-01 (revisión de UX, Etapa 3): el pie sigue la estructura de la barra. */
describe("Footer", () => {
  it("FT-01: tres grupos (Campañas, Herramientas, Biblioteca) con los enlaces actuales", async () => {
    render(<NextIntlClientProvider locale="es" messages={es}>{await Footer()}</NextIntlClientProvider>);
    const nav = screen.getByRole("navigation", { name: "Secundaria" });
    const group = (name: string) => within(nav).getByRole("list", { name });
    expect(within(group("Campañas")).getByRole("link", { name: "Mis campañas" })).toHaveAttribute("href", ROUTES.campaigns);
    const tools = group("Herramientas");
    expect(within(tools).getByRole("link", { name: "Gestor de iniciativa" })).toHaveAttribute("href", ROUTES.tools.initiative);
    expect(within(tools).getByRole("link", { name: "Gestor de tiradas" })).toHaveAttribute("href", ROUTES.tools.dice);
    expect(within(tools).getByRole("link", { name: "Fabricación" })).toHaveAttribute("href", ROUTES.tools.crafting);
    const lib = group("Biblioteca");
    for (const [name, href] of [["Conjuros", ROUTES.pf.spells], ["Dotes", ROUTES.pf.feats], ["Clases", ROUTES.pf.classes], ["Reglas", ROUTES.pf.rules], ["Contenido casero", ROUTES.library.homebrew]]) {
      expect(within(lib).getByRole("link", { name })).toHaveAttribute("href", href);
    }
    expect(screen.getByText(/uses trademarks and\/or copyrights owned by Paizo Inc\./)).toBeInTheDocument();
  });
});
