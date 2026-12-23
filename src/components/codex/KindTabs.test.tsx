import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams("q=fuego&pagina=3"),
}));

import { renderWithIntl } from "@/test/render";
import { kindGroupsOf } from "@/lib/codex/editions";
import { KindTabs } from "./CodexShell";

/** KG-01 y KT-01..03 (revisión de UX, Etapa 4): pestañas de la biblioteca agrupadas. */

describe("kindGroupsOf", () => {
  it("KG-01: PF1 tiene cuatro grupos con todos los tipos; D&D 5e, tres de un tipo cada uno", () => {
    expect(kindGroupsOf("PF1E")).toEqual([
      { group: "character", kinds: ["classes", "races", "skills", "feats", "abilities"] },
      { group: "magic", kinds: ["spells"] },
      { group: "equipment", kinds: ["items"] },
      { group: "rules", kinds: ["rules", "templates", "tables"] },
    ]);
    expect(kindGroupsOf("DND5E_2014")).toEqual([
      { group: "character", kinds: ["feats"] },
      { group: "magic", kinds: ["spells"] },
      { group: "rules", kinds: ["rules"] },
    ]);
  });
});

describe("KindTabs", () => {
  beforeEach(() => push.mockReset());

  it("KT-01: en PF1, las pestañas van por grupo con nombre y la activa tiene aria-current", () => {
    renderWithIntl(<KindTabs slug="pf1" kind="classes" />);
    const nav = screen.getByRole("navigation", { name: "Tipo de contenido" });
    const group = (name: string) => within(nav).getByRole("list", { name });
    expect(within(group("Personaje")).getAllByRole("link").map((a) => a.textContent)).toEqual(["Clases", "Razas", "Habilidades", "Dotes", "Aptitudes"]);
    expect(within(group("Magia")).getAllByRole("link").map((a) => a.textContent)).toEqual(["Conjuros"]);
    expect(within(group("Equipo")).getAllByRole("link").map((a) => a.textContent)).toEqual(["Objetos"]);
    expect(within(group("Reglas")).getAllByRole("link").map((a) => a.textContent)).toEqual(["Reglas", "Plantillas", "Tablas"]);
    expect(within(nav).getByRole("link", { name: "Clases" })).toHaveAttribute("aria-current", "page");
    // Cambiar de tipo conserva el texto buscado, no la página.
    expect(within(nav).getByRole("link", { name: "Conjuros" })).toHaveAttribute("href", "/biblioteca/pf1/conjuros?q=fuego");
  });

  it("KT-02: en D&D 5e no hay grupos vacíos ni tipos de PF1", () => {
    renderWithIntl(<KindTabs slug="dnd5-2014" kind="spells" />);
    const nav = screen.getByRole("navigation", { name: "Tipo de contenido" });
    expect(within(nav).getAllByRole("list").map((l) => l.getAttribute("aria-labelledby") && l.textContent)).toHaveLength(3);
    expect(within(nav).queryByRole("list", { name: "Equipo" })).not.toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: "Clases" })).not.toBeInTheDocument();
  });

  it("KT-03: el selector del celular tiene los mismos tipos por grupo y navega al elegir", () => {
    renderWithIntl(<KindTabs slug="pf1" kind="classes" />);
    const select = screen.getByRole("combobox", { name: "Tipo de contenido" });
    expect(select).toHaveValue("classes");
    const groups = Array.from(select.querySelectorAll("optgroup")).map((g) => [g.label, Array.from(g.querySelectorAll("option")).map((o) => o.textContent)]);
    expect(groups).toEqual([
      ["Personaje", ["Clases", "Razas", "Habilidades", "Dotes", "Aptitudes"]],
      ["Magia", ["Conjuros"]],
      ["Equipo", ["Objetos"]],
      ["Reglas", ["Reglas", "Plantillas", "Tablas"]],
    ]);
    fireEvent.change(select, { target: { value: "items" } });
    expect(push).toHaveBeenCalledWith("/biblioteca/pf1/objetos?q=fuego");
  });
});
