import { describe, expect, it } from "vitest";
import { buildCsp, createNonce } from "./csp";

const directive = (csp: string, name: string) =>
  csp.split("; ").find((d) => d.startsWith(`${name} `))?.slice(name.length + 1).split(" ") ?? [];

// SH-01
describe("buildCsp", () => {
  it("en producción solo deja correr scripts con el nonce, sin eval ni inline", () => {
    const csp = buildCsp("abc");
    expect(directive(csp, "script-src")).toEqual(["'self'", "'nonce-abc'", "'strict-dynamic'"]);
    expect(csp).not.toContain("unsafe-eval");
    expect(directive(csp, "script-src")).not.toContain("'unsafe-inline'");
  });

  it("bloquea frames, plugins y peticiones a otros orígenes", () => {
    const csp = buildCsp("abc");
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "connect-src")).toEqual(["'self'"]);
    expect(directive(csp, "form-action")).toEqual(["'self'"]);
  });

  it("admite imágenes de Cloudinary y la vista previa local", () => {
    expect(directive(buildCsp("abc"), "img-src")).toEqual(["'self'", "data:", "blob:", "https://res.cloudinary.com"]);
  });

  it("en desarrollo suma eval y el websocket de recarga", () => {
    const csp = buildCsp("abc", true);
    expect(directive(csp, "script-src")).toContain("'unsafe-eval'");
    expect(directive(csp, "connect-src")).toContain("ws:");
  });
});

describe("createNonce", () => {
  it("genera valores distintos de 128 bits", () => {
    const a = createNonce();
    expect(atob(a)).toHaveLength(16);
    expect(createNonce()).not.toBe(a);
  });
});
