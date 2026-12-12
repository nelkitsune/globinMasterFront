import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render";

const nav = vi.hoisted(() => ({ pathname: "/biblioteca/pathfinder/conjuros", search: "" }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

import { AdSlot } from "./AdSlot";

const enable = () => {
  vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT", "ca-pub-1234567890123456");
  vi.stubEnv("NEXT_PUBLIC_ADSENSE_SLOT_COMPENDIUM", "1111111111");
  vi.stubEnv("NEXT_PUBLIC_ADSENSE_SLOT_TOOLS", "2222222222");
};

beforeEach(() => {
  nav.pathname = "/biblioteca/pathfinder/conjuros";
  nav.search = "";
  window.adsbygoogle = [];
});
afterEach(() => vi.unstubAllEnvs());

// AD-03
describe("AdSlot", () => {
  it("sin la configuración de AdSense no muestra nada", () => {
    const { container } = renderWithIntl(<AdSlot placement="compendium" />);
    expect(container).toBeEmptyDOMElement();
    expect(window.adsbygoogle).toHaveLength(0);
  });

  it("en el compendio muestra el bloque con su etiqueta, reserva espacio y lo pide una vez", () => {
    enable();
    renderWithIntl(<AdSlot placement="compendium" />);
    const aside = screen.getByRole("complementary", { name: "Publicidad" });
    const ins = aside.querySelector("ins.adsbygoogle");
    expect(ins).toHaveAttribute("data-ad-client", "ca-pub-1234567890123456");
    expect(ins).toHaveAttribute("data-ad-slot", "1111111111");
    expect(ins?.className).toContain("min-h-[280px]");
    expect(window.adsbygoogle).toHaveLength(1);
  });

  it("no aparece en una ruta de otra ubicación ni en una sin anuncios", () => {
    enable();
    nav.pathname = "/herramientas/tiradas";
    const a = renderWithIntl(<AdSlot placement="compendium" />);
    expect(a.container).toBeEmptyDOMElement();
    a.unmount();
    nav.pathname = "/campanas/5";
    const b = renderWithIntl(<AdSlot placement="tools" />);
    expect(b.container).toBeEmptyDOMElement();
  });

  it("en una herramienta con ?campana= no aparece", () => {
    enable();
    nav.pathname = "/herramientas/iniciativa";
    nav.search = "campana=3";
    const { container } = renderWithIntl(<AdSlot placement="tools" />);
    expect(container).toBeEmptyDOMElement();
  });
});
