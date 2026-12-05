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

  it("cada respuesta lleva un nonce distinto y se lo pasa a Next en la petición", () => {
    const a = middleware(req("/conjuros"));
    const b = middleware(req("/conjuros"));
    const nonce = (r: Response) => r.headers.get("content-security-policy")!.match(/'nonce-([^']+)'/)![1];
    expect(nonce(a)).not.toBe(nonce(b));
    expect(a.headers.get("x-middleware-request-x-nonce")).toBe(nonce(a));
  });
});
