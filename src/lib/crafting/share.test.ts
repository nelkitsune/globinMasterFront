import { describe, expect, it } from "vitest";
import {
  EXPORT_FORMAT,
  MAX_IMPORT_BYTES,
  MAX_SHARE_CHARS,
  decodeShare,
  encodeShare,
  exportDesign,
  exportFileName,
  importDesign,
  readDraft,
} from "./share";
import type { MundaneCraftRequest } from "@/types/crafting";

/** SV-01..08: enlace compartido (fragmento #d=…) y archivo JSON de un diseño (Etapa 7). */

const request = { edition: "PF1E", itemId: 1421, checkBonus: 10, period: "WEEK" } as unknown as MundaneCraftRequest;

const b64url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

describe("enlace compartido", () => {
  it("SV-01: ida y vuelta, con acentos en el nombre y sin caracteres fuera de base64url", () => {
    const frag = encodeShare({ kind: "MUNDANE", request, name: "Espada «larga» de prueba" });
    expect(frag).toMatch(/^d=[A-Za-z0-9_-]+$/);
    expect(decodeShare(`#${frag}`)).toEqual({ kind: "MUNDANE", request, name: "Espada «larga» de prueba" });
    // Sin '#' también.
    expect(decodeShare(frag!)?.kind).toBe("MUNDANE");
  });

  it("SV-02: rechaza fragmentos rotos, de otra versión, de otra edición o de otro tipo", () => {
    expect(decodeShare("")).toBeNull();
    expect(decodeShare("#d=")).toBeNull();
    expect(decodeShare("#d=%%%")).toBeNull();
    expect(decodeShare(`#d=${b64url("no es json")}`)).toBeNull();
    expect(decodeShare(`#d=${b64url(JSON.stringify({ v: 2, e: "PF1E", k: "MUNDANE", r: {} }))}`)).toBeNull();
    expect(decodeShare(`#d=${b64url(JSON.stringify({ v: 1, e: "DND5E_2014", k: "MUNDANE", r: {} }))}`)).toBeNull();
    expect(decodeShare(`#d=${b64url(JSON.stringify({ v: 1, e: "PF1E", k: "CURSE", r: {} }))}`)).toBeNull();
    expect(decodeShare(`#d=${b64url(JSON.stringify({ v: 1, e: "PF1E", k: "MAGIC", r: [] }))}`)).toBeNull();
    // Bytes que no son UTF-8 válido.
    expect(decodeShare(`#d=${btoa("\xff\xfe").replace(/=+$/, "")}`)).toBeNull();
  });

  it("SV-03: un pedido que no entra en una URL razonable no da enlace, y uno demasiado largo no se lee", () => {
    const huge = { ...request, note: "x".repeat(MAX_SHARE_CHARS) } as unknown as MundaneCraftRequest;
    expect(encodeShare({ kind: "MUNDANE", request: huge })).toBeNull();
    expect(decodeShare(`#d=${"A".repeat(MAX_SHARE_CHARS + 1)}`)).toBeNull();
  });
});

describe("archivo JSON", () => {
  const draft = { wizard: "mundane", form: { source: "item" } };

  it("SV-04: exportar e importar devuelve el mismo diseño", () => {
    const text = exportDesign({ name: "Mi espada", note: "Para la sesión 3", kind: "MUNDANE", request, draft: draft as never });
    expect(JSON.parse(text).format).toBe(EXPORT_FORMAT);
    expect(importDesign(text)).toEqual({
      ok: true,
      design: { name: "Mi espada", note: "Para la sesión 3", kind: "MUNDANE", request, draft },
    });
  });

  it("SV-05: rechaza lo que no es un diseño y los archivos demasiado grandes", () => {
    expect(importDesign("{")).toEqual({ ok: false, error: "invalid" });
    expect(importDesign(JSON.stringify({ format: "otra-cosa", v: 1, edition: "PF1E", kind: "MUNDANE", request: {} }))).toEqual({ ok: false, error: "invalid" });
    expect(importDesign(JSON.stringify({ format: EXPORT_FORMAT, v: 1, edition: "PF1E", kind: "CURSE", request: {} }))).toEqual({ ok: false, error: "invalid" });
    expect(importDesign(JSON.stringify({ format: EXPORT_FORMAT, v: 1, edition: "PF1E", kind: "MAGIC" }))).toEqual({ ok: false, error: "invalid" });
    expect(importDesign(" ".repeat(MAX_IMPORT_BYTES + 1))).toEqual({ ok: false, error: "tooLarge" });
  });

  it("SV-06: un borrador con otra forma se descarta sin rechazar el diseño, y nombre y nota se recortan", () => {
    const r = importDesign(JSON.stringify({
      format: EXPORT_FORMAT, v: 1, edition: "PF1E", kind: "MUNDANE", request,
      name: `  ${"n".repeat(250)}  `, note: 42, draft: { wizard: "maldicion", form: {} },
    }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.design.name).toHaveLength(200);
    expect(r.design.note).toBeNull();
    expect(r.design.draft).toBeNull();
  });

  it("SV-07: el borrador de material especial necesita también el material", () => {
    expect(readDraft({ wizard: "material", form: {} })).toBeNull();
    expect(readDraft({ wizard: "material", form: {}, mat: {} })).not.toBeNull();
    expect(readDraft({ wizard: "poison", form: {} })).not.toBeNull();
    expect(readDraft({ wizard: "otro", form: {} })).toBeNull();
    expect(readDraft(null)).toBeNull();
  });

  it("SV-09: los borradores de los asistentes viejos de material y de veneno se abren en el mundano", () => {
    const mat = { code: "MITHRAL", composition: true };
    const material = readDraft({ wizard: "material", form: { source: "manual", dcRow: "martialWeapon", price: "15" }, mat });
    expect(material).toMatchObject({ wizard: "mundane", form: { source: "manual", dcRow: "martialWeapon", price: "15", withMaterial: true }, mat });
    const item = { head: { id: 1984 } };
    const poison = readDraft({ wizard: "poison", form: { item, quantity: "3", skillBonus: "12", poisonUse: true, alchemyLab: true, ignorado: 1 } });
    expect(poison).toMatchObject({ wizard: "mundane", form: { source: "library", item, quantity: "3", skillBonus: "12", poisonUse: true, alchemyLab: true } });
    expect(poison!.form).not.toHaveProperty("ignorado");
    expect(readDraft({ wizard: "mundane", form: {}, mat: 3 })).toBeNull();
  });

  it("SV-08: el nombre del archivo no lleva acentos ni caracteres raros", () => {
    expect(exportFileName("Espada «larga» +1 / mithril")).toBe("espada-larga-1-mithril.fabricacion.json");
    expect(exportFileName("¿¡!?")).toBe("diseno.fabricacion.json");
  });
});
