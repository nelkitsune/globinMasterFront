import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";
import type { Feat } from "@/api/featsApi";
import { FeatView } from "./FeatView";

/** FI-04: la ficha de una dote del libro dibuja sus tablas dentro del beneficio (V78). */

const leadership: Feat = {
  id: 141,
  name: "Liderazgo",
  code: "LEADERSHIP",
  description: "",
  prerequisitesText: "Nivel de personaje 7.",
  benefit: "Esta dote permite atraer a un allegado leal.\n\nModificadores al liderazgo: diversos factores.\n\nPuntuación de liderazgo: tu nivel.",
  tipo: ["GENERAL"],
  bookTables: [
    {
      field: "benefit",
      afterParagraph: 1,
      title: null,
      columns: ["El líder tiene una reputación de…", "Modificador"],
      rows: [["Gran renombre", "+2"]],
      notes: [],
    },
    {
      field: "benefit",
      afterParagraph: 2,
      title: "Tabla 5-2: Liderazgo",
      columns: ["Punt. de Liderazgo", "Nivel allegado", "1º"],
      rows: [["10", "7º", "5"]],
      notes: [],
      group: { title: "Número de seguidores/nivel", from: 2 },
    },
  ],
  contentLocale: "es",
  availableLocales: ["es", "en"],
  edition: "PF1E",
  ownerUserId: null,
};

const featFetch = vi.hoisted(() => vi.fn());
vi.mock("@/api/featsApi", async (orig) => ({ ...(await orig<typeof import("@/api/featsApi")>()), getFeatById: featFetch }));
vi.mock("@/api/codexApi", async (orig) => ({ ...(await orig<typeof import("@/api/codexApi")>()), getCodexFeat: vi.fn(() => new Promise(() => {})) }));

describe("ficha de dote con tablas del libro", () => {
  it("FI-04: cada tabla va después de su párrafo del beneficio, con el encabezado agrupado", () => {
    featFetch.mockResolvedValue(leadership);
    renderWithIntl(<FeatView id={141} slug="pf1" initialFeat={leadership} />);
    const benefit = screen.getByRole("heading", { level: 2, name: "Beneficio" }).parentElement!;
    const order = Array.from(benefit.querySelectorAll("p, table")).map((el) =>
      el.tagName === "TABLE" ? `T:${el.querySelector("th")?.textContent}` : el.textContent?.slice(0, 20)
    );
    expect(order).toEqual([
      "Esta dote permite at",
      "Modificadores al lid",
      "T:El líder tiene una reputación de…",
      "Puntuación de lidera",
      "T:Punt. de Liderazgo",
    ]);
    const t52 = within(benefit).getByRole("table", { name: "Tabla 5-2: Liderazgo" });
    expect(within(t52).getByRole("columnheader", { name: "Número de seguidores/nivel" })).toHaveAttribute("colspan", "1");
  });

  it("FI-04b: sin tablas, el beneficio sigue siendo texto", () => {
    const plain = { ...leadership, bookTables: undefined };
    featFetch.mockResolvedValue(plain);
    renderWithIntl(<FeatView id={141} slug="pf1" initialFeat={plain} />);
    const benefit = screen.getByRole("heading", { level: 2, name: "Beneficio" }).parentElement!;
    expect(benefit.querySelector("table")).toBeNull();
    expect(benefit.textContent).toContain("Puntuación de liderazgo: tu nivel.");
  });
});
