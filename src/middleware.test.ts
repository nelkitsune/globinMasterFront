// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "./middleware";

const req = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, { headers: cookie ? { cookie } : {} });

// SH-02 / FU-10
describe("middleware", () => {
  it("una ruta privada sin sesión redirige al login con la ruta de vuelta", () => {
    const res = middleware(req("/campanas/4?tab=pjs"));
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/campanas/4?tab=pjs");
  });

  it("RT-04 el contenido casero es privado; la biblioteca, las herramientas y el inicio no", () => {
    expect(middleware(req("/biblioteca/contenido-casero")).status).toBe(307);
    for (const path of ["/", "/biblioteca", "/biblioteca/pf1/conjuros/885", "/herramientas/iniciativa", "/herramientas/tiradas"]) {
      expect(middleware(req(path)).headers.get("location"), path).toBeNull();
    }
  });

  it("RT-06 las herramientas y sus ventanas son públicas, pero con ?campana= piden sesión", () => {
    for (const path of ["/ventana/iniciativa", "/ventana/tiradas", "/herramientas/iniciativa"]) {
      expect(middleware(req(path)).headers.get("location"), path).toBeNull();
    }
    const res = middleware(req("/ventana/iniciativa?campana=4"));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).searchParams.get("next")).toBe("/ventana/iniciativa?campana=4");
    expect(middleware(req("/herramientas/iniciativa?campana=4")).status).toBe(307);
    expect(middleware(req("/ventana/iniciativa?campana=4", "gm_session=x")).headers.get("location")).toBeNull();
  });

  it("una ruta privada con la cookie de sesión sigue y lleva CSP", () => {
    const res = middleware(req("/perfil", "gm_session=x"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("content-security-policy")).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  });

  it("LG-05 un documento legal inexistente se reescribe a una ruta 404; los existentes siguen", () => {
    const missing = middleware(req("/legal/no-existe"));
    expect(missing.headers.get("x-middleware-rewrite")).toContain("/_documento-inexistente");
    expect(missing.headers.get("content-security-policy")).toBeTruthy();
    const ok = middleware(req("/legal/privacidad"));
    expect(ok.headers.get("x-middleware-rewrite")).toBeNull();
    expect(middleware(req("/legal")).headers.get("x-middleware-rewrite")).toBeNull();
  });

  it("FI-01 las introducciones de capítulo existen solo en PF1 y solo en habilidades, dotes y objetos", () => {
    const rewrite = (path: string) => middleware(req(path)).headers.get("x-middleware-rewrite");
    expect(rewrite("/biblioteca/pf1/dotes/introduccion")).toBeNull();
    expect(rewrite("/biblioteca/pf1/habilidades/introduccion")).toBeNull();
    expect(rewrite("/biblioteca/pf1/objetos/introduccion")).toBeNull();
    expect(rewrite("/biblioteca/pf2r/objetos/introduccion")).toContain("/_documento-inexistente");
    // La ficha de un objeto casero no es un tipo del Codex de una edición desconocida.
    expect(rewrite("/biblioteca/contenido-casero/objetos/7")).toBeNull();
    expect(rewrite("/biblioteca/pf9/objetos/7")).toContain("/_documento-inexistente");
    expect(rewrite("/biblioteca/pf2r/dotes/introduccion")).toContain("/_documento-inexistente");
    expect(rewrite("/biblioteca/pf1/conjuros/introduccion")).toContain("/_documento-inexistente");
    // En otra edición las dotes sí existen: la lista y las fichas siguen.
    expect(rewrite("/biblioteca/pf2r/dotes")).toBeNull();
    expect(rewrite("/biblioteca/pf2r/dotes/12")).toBeNull();
  });

  it("cada respuesta lleva un nonce distinto y se lo pasa a Next en la petición", () => {
    const a = middleware(req("/biblioteca/pf1/conjuros"));
    const b = middleware(req("/biblioteca/pf1/conjuros"));
    const nonce = (r: Response) => r.headers.get("content-security-policy")!.match(/'nonce-([^']+)'/)![1];
    expect(nonce(a)).not.toBe(nonce(b));
    expect(a.headers.get("x-middleware-request-x-nonce")).toBe(nonce(a));
  });
});
