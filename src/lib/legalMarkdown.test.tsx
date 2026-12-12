import { readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import es from "../../messages/es.json";
import en from "../../messages/en.json";
import { LEGAL_DOCS } from "./legalDocs";
import { parseLegalMarkdown, slugify } from "./legalMarkdown";

const renderDoc = (md: string) => render(<div>{parseLegalMarkdown(md).body}</div>).container;

describe("LG-01 parseLegalMarkdown", () => {
  it("separa el título y arma ids estables para los títulos", () => {
    const doc = parseLegalMarkdown("# Términos\n\n## Quién presta el servicio\n\nTexto.\n\n## Contacto\n");
    expect(doc.title).toBe("Términos");
    expect(doc.headings.map((h) => h.id)).toEqual(["quien-presta-el-servicio", "contacto"]);
    expect(slugify("Ley aplicable y jurisdicción")).toBe("ley-aplicable-y-jurisdiccion");
  });

  it("resalta los datos pendientes y avisa que el documento es un borrador", () => {
    const md = "Titular: [COMPLETAR: nombre].";
    expect(parseLegalMarkdown(md).hasPlaceholders).toBe(true);
    expect(renderDoc(md).querySelector("mark")?.textContent).toBe("[COMPLETAR: nombre]");
    expect(parseLegalMarkdown("Sin pendientes.").hasPlaceholders).toBe(false);
  });

  it("muestra las notas [!REVISAR] como nota para la revisión legal", () => {
    const c = renderDoc("> [!REVISAR] Confirmar el plazo.\n\nTexto normal.");
    const aside = c.querySelector("aside.legal-review");
    expect(aside?.textContent).toContain("Confirmar el plazo.");
    expect(aside?.textContent).not.toContain("[!REVISAR]");
  });

  it("no genera HTML ni enlaces con esquemas peligrosos", () => {
    const c = renderDoc('Hola <script>alert(1)</script> y [clic](javascript:alert(1)) y [ok](https://paizo.com).');
    expect(c.querySelector("script")).toBeNull();
    expect(c.textContent).toContain("<script>alert(1)</script>");
    const links = [...c.querySelectorAll("a")];
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("https://paizo.com");
    expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("renderiza tablas, listas y bloques literales", () => {
    const c = renderDoc("| A | B |\n|---|---|\n| 1 | **2** |\n\n- uno\n- dos\n\n1. a\n2. b\n\n```\n1. Definitions:\n(a) texto\n```");
    expect(c.querySelectorAll("th")).toHaveLength(2);
    expect(c.querySelector("td strong")?.textContent).toBe("2");
    expect(c.querySelectorAll("ul li")).toHaveLength(2);
    expect(c.querySelectorAll("ol li")).toHaveLength(2);
    expect(c.querySelector("pre")?.textContent).toBe("1. Definitions:\n(a) texto");
  });
});

describe("LG-02 documentos legales", () => {
  const read = (slug: string) => readFileSync(path.join(process.cwd(), "content", "legal", "es", `${slug}.md`), "utf8");

  it.each(LEGAL_DOCS)("%s existe, tiene título, versión y nombre en los dos idiomas", (slug) => {
    const source = read(slug);
    const doc = parseLegalMarkdown(source);
    expect(doc.title.length).toBeGreaterThan(3);
    expect(source).toMatch(/\*\*Versión:\*\* \d{4}-\d{2}-\d{2}/);
    expect((es.legal.docs as Record<string, { name: string }>)[slug]?.name).toBeTruthy();
    expect((en.legal.docs as Record<string, { name: string }>)[slug]?.name).toBeTruthy();
  });

  it("los enlaces internos apuntan a páginas que existen", () => {
    const routes = new Set(["/perfil", "/acerca", ...LEGAL_DOCS.map((d) => `/legal/${d}`)]);
    for (const slug of LEGAL_DOCS) {
      const source = read(slug);
      for (const [, href] of source.matchAll(/\]\((\/[^)#\s]*)(?:#[^)]*)?\)/g)) {
        expect(routes, `${slug} enlaza a ${href}`).toContain(href);
      }
      // Los anclajes a #contacto de los términos tienen que existir.
      if (source.includes("/legal/terminos#contacto") || source.includes("](#contacto)")) {
        expect(parseLegalMarkdown(read("terminos")).headings.map((h) => h.id)).toContain("contacto");
      }
    }
  });

  it("licencias tiene la OGL y la sección 15 completa de cada libro (o el pendiente marcado)", () => {
    const source = read("licencias");
    const start = source.indexOf("<!-- seccion15:inicio -->");
    const end = source.indexOf("<!-- seccion15:fin -->");
    expect(start).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(start);
    const block = source.slice(start, end);
    const entries = /```\n15\. COPYRIGHT NOTICE\n([\s\S]*?)\n```/.exec(block)?.[1].split("\n") ?? [];
    expect(entries.length).toBeGreaterThan(250);
    expect(entries[0]).toMatch(/^Open Game License v 1\.0a/);
    expect(entries.some((e) => e.startsWith("Pathfinder Roleplaying Game Core Rulebook"))).toBe(true);
    expect(entries.some((e) => e.startsWith("Foundry Virtual Tabletop"))).toBe(true);
    expect(source).toContain("OPEN GAME LICENSE Version 1.0a");
    // Las marcas no se ven en la página.
    expect(renderDoc(source).innerHTML).not.toContain("seccion15");
  });

  it("la versión de los documentos coincide con la que guarda el backend al registrarse", () => {
    const props = readFileSync(path.join(process.cwd(), "..", "GoblinMaster", "src", "main", "resources", "application.properties"), "utf8");
    const backendVersion = /app\.legal\.terms-version=\$\{LEGAL_TERMS_VERSION:([\d-]+)\}/.exec(props)?.[1];
    for (const slug of ["terminos", "privacidad"]) {
      expect(read(slug)).toContain(`**Versión:** ${backendVersion}`);
    }
  });

  it("el aviso de la Community Use Policy de Paizo está textual", () => {
    const notice =
      "Goblin Master uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy (paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access this content. Goblin Master is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit paizo.com.";
    expect(read("propiedad-intelectual")).toContain(notice);
    const footer = readFileSync(path.join(process.cwd(), "src", "components", "layout", "Footer.tsx"), "utf8")
      .replace(/&apos;/g, "'")
      .replace(/\s+/g, " ");
    expect(footer).toContain(notice);
  });
});
