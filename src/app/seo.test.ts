import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./ads.txt/route";
import robots from "./robots";
import sitemap from "./sitemap";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// AD-04
describe("ads.txt", () => {
  it("sin AdSense responde 404", async () => {
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT", "");
    expect(GET().status).toBe(404);
  });

  it("con AdSense declara a Google como vendedor directo", async () => {
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT", "ca-pub-1234567890123456");
    const res = GET();
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
  });
});

// AD-05
describe("robots y sitemap", () => {
  it("robots.txt deja rastrear lo público, no lo privado, y apunta al sitemap", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://goblin.example/");
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.allow).toBe("/");
    expect(rule.disallow).toEqual(expect.arrayContaining(["/campanas", "/perfil/", "/ventana/", "/api/"]));
    expect(r.sitemap).toBe("https://goblin.example/sitemap.xml");
  });

  it("el sitemap lista las páginas públicas y las fichas del compendio", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://goblin.example");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const body = url.includes("/api/magic/spells")
          ? [{ id: 1 }, { id: 2 }]
          : url.includes("/api/rules")
            ? [{ id: 7 }]
            : url.includes("page=0")
              ? { content: [{ id: 10 }], last: false }
              : { content: [{ id: 11 }], last: true };
        return new Response(JSON.stringify(body), { status: 200 });
      }),
    );
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain("https://goblin.example");
    expect(urls).toContain("https://goblin.example/acerca");
    expect(urls).toContain("https://goblin.example/legal/licencias");
    expect(urls).toContain("https://goblin.example/biblioteca/pathfinder/conjuros/2");
    expect(urls).toContain("https://goblin.example/biblioteca/pathfinder/dotes/11");
    expect(urls).toContain("https://goblin.example/biblioteca/pathfinder/reglas/7");
    expect(urls.some((u) => u.includes("/campanas"))).toBe(false);
  });

  it("si el backend no responde, el sitemap sale igual con las páginas fijas", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("caído"); }));
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain("http://localhost:3000/biblioteca/pathfinder/conjuros");
    expect(urls.some((u) => /\/conjuros\/\d/.test(u))).toBe(false);
  });
});
