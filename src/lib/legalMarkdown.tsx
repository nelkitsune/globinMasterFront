import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Markdown mínimo para los documentos legales de content/legal (contenido propio, no del usuario).
 * Devuelve elementos de React, así que no hace falta dangerouslySetInnerHTML y no hay HTML crudo:
 * cualquier "<" del texto se muestra como texto.
 *
 * Soporta: # a ####, párrafos, listas (- y 1.), citas (>), tablas con |, bloques ``` literales, --- y, en línea,
 * **negrita**, *cursiva*, `código` y [enlaces](url). Además:
 * - "[COMPLETAR: …]" se resalta, para que ningún dato pendiente pase desapercibido;
 * - una cita que empieza con "[!REVISAR]" es una nota para la revisión legal.
 */

export interface LegalHeading {
  id: string;
  text: string;
  level: number;
}

export interface ParsedLegalDoc {
  title: string;
  headings: LegalHeading[];
  hasPlaceholders: boolean;
  body: ReactNode;
}

const PLACEHOLDER = /\[COMPLETAR[^\]]*\]/;

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Texto plano de una línea con marcas en línea (para títulos e ids). */
function plain(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/`(.+?)`/g, "$1").replace(/\[(.+?)\]\((.+?)\)/g, "$1");
}

export function renderInline(text: string, keyPrefix = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  // Orden de prioridad: marcador, código, enlace, negrita, cursiva.
  const re = /(\[COMPLETAR[^\]]*\])|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${n++}`;
    if (m[1]) {
      out.push(<mark key={key} className="legal-placeholder">{m[1]}</mark>);
    } else if (m[2]) {
      out.push(<code key={key}>{m[2]}</code>);
    } else if (m[3]) {
      const href = m[4];
      const label = renderInline(m[3], key);
      if (href.startsWith("/") || href.startsWith("#")) {
        out.push(<Link key={key} href={href}>{label}</Link>);
      } else if (/^(https?:|mailto:)/.test(href)) {
        out.push(<a key={key} href={href} rel="noopener noreferrer" target={href.startsWith("mailto:") ? undefined : "_blank"}>{label}</a>);
      } else {
        out.push(m[0]); // esquema no admitido (javascript:, data:…): se deja como texto
      }
    } else if (m[5]) {
      out.push(<strong key={key}>{renderInline(m[5], key)}</strong>);
    } else if (m[6]) {
      out.push(<em key={key}>{renderInline(m[6], key)}</em>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const splitRow = (line: string) =>
  line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

/** Nombres accesibles de los bloques especiales (llegan traducidos desde la página). */
export type LegalLabels = { verbatim: string; review: string };
const DEFAULT_LABELS: LegalLabels = { verbatim: "Texto literal", review: "Nota para la revisión legal" };

export function parseLegalMarkdown(source: string, labels: LegalLabels = DEFAULT_LABELS): ParsedLegalDoc {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  const headings: LegalHeading[] = [];
  const usedIds = new Set<string>();
  let title = "";
  let i = 0;
  let k = 0;
  const key = () => `b${k++}`;

  const uniqueId = (text: string) => {
    const base = slugify(text) || "seccion";
    let id = base;
    for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
    usedIds.add(id);
    return id;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    // Comentarios de una línea (marcas para las herramientas, como las de la sección 15): no se muestran.
    if (/^<!--.*-->\s*$/.test(line.trim())) {
      i++;
      continue;
    }

    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const text = h[2].trim();
      if (level === 1 && !title) {
        title = plain(text);
      } else {
        const id = uniqueId(plain(text));
        headings.push({ id, text: plain(text), level });
        const Tag = `h${Math.min(level, 4)}` as "h2" | "h3" | "h4";
        blocks.push(<Tag key={key()} id={id}>{renderInline(text)}</Tag>);
      }
      i++;
      continue;
    }

    if (line.startsWith("```")) {
      // Bloque literal (textos de licencias que tienen que reproducirse tal cual).
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i++; // cierre
      // Tiene scroll propio: con tabIndex se puede enfocar y desplazar con el teclado (axe:
      // scrollable-region-focusable).
      blocks.push(
        <pre key={key()} className="legal-verbatim" tabIndex={0} role="region" aria-label={labels.verbatim}>
          {code.join("\n")}
        </pre>,
      );
      continue;
    }

    if (/^-{3,}\s*$/.test(line)) {
      blocks.push(<hr key={key()} />);
      i++;
      continue;
    }

    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) quote.push(lines[i++].replace(/^>\s?/, ""));
      const review = /^\[!REVISAR\]\s*/.test(quote[0] ?? "");
      if (review) quote[0] = quote[0].replace(/^\[!REVISAR\]\s*/, "");
      const inner = parseLegalMarkdown(quote.join("\n")).body;
      blocks.push(
        review ? (
          <aside key={key()} className="legal-review" aria-label={labels.review}>
            <p className="legal-review-label">Revisar con un abogado</p>
            {inner}
          </aside>
        ) : (
          <blockquote key={key()}>{inner}</blockquote>
        ),
      );
      continue;
    }

    if (line.trim().startsWith("|") && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      const header = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(splitRow(lines[i++]));
      const tk = key();
      blocks.push(
        <div key={tk} className="legal-table">
          <table>
            <thead>
              <tr>{header.map((c, j) => <th key={j} scope="col">{renderInline(c, `${tk}h${j}`)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>{r.map((c, j) => <td key={j}>{renderInline(c, `${tk}r${ri}c${j}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    const listMatch = /^(\s*)([-*]|\d+\.)\s+/.exec(line);
    if (listMatch) {
      const ordered = /\d/.test(listMatch[2]);
      const items: string[] = [];
      while (i < lines.length) {
        const item = /^\s*([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
        if (item && /\d/.test(item[1]) === ordered) {
          items.push(item[2]);
          i++;
        } else if (lines[i].startsWith("  ") && lines[i].trim() && items.length) {
          items[items.length - 1] += " " + lines[i].trim(); // continuación del ítem
          i++;
        } else break;
      }
      const lk = key();
      const children = items.map((it, j) => <li key={j}>{renderInline(it, `${lk}-${j}`)}</li>);
      blocks.push(ordered ? <ol key={lk}>{children}</ol> : <ul key={lk}>{children}</ul>);
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|>|```|-{3,}\s*$|\s*([-*]|\d+\.)\s+)/.test(lines[i]) &&
      !lines[i].trim().startsWith("|")
    ) {
      para.push(lines[i++].trim());
    }
    if (para.length) {
      const pk = key();
      blocks.push(<p key={pk}>{renderInline(para.join(" "), pk)}</p>);
    } else {
      i++; // línea que no encaja en nada: se saltea para no quedar en un bucle
    }
  }

  return { title, headings, hasPlaceholders: PLACEHOLDER.test(source), body: <>{blocks}</> };
}
