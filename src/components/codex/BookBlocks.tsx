"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ROUTES } from "@/lib/routes";
import type { BookBlock } from "@/types/codex";

/** Etiquetas con que el libro abre los apartados de una habilidad ("Prueba: …"); se destacan en negrita. */
const LABEL = /^(Prueba|Acción|Probar de nuevo|Especial|No entrenad[ao]|Restricción|Check|Action|Try Again|Special|Untrained|Restriction):\s/;

function Paragraph({ text, label }: { text: string; label?: string | null }) {
  const m = label ? null : LABEL.exec(text);
  return (
    <p className="prose-rules mb-3 text-[1.05rem] last:mb-0">
      {label ? (
        // El libro abre la descripción con el nombre en negrita ("Adamantita: …").
        <>
          <strong className="font-semibold">{label}:</strong> {text}
        </>
      ) : m ? (
        <>
          <strong className="font-semibold">{m[1]}:</strong> {text.slice(m[0].length)}
        </>
      ) : (
        text
      )}
    </p>
  );
}

/** Tablas con muchas columnas (la 4-3 tiene 14): celdas más angostas para que entren sin desplazarse. */
const WIDE = 8;
/** Sangría de las filas de la Tabla 5-1, por nivel (0 a 3). */
const INDENT = ["", "pl-4", "pl-8", "pl-12"];

/**
 * Si la tabla no entra y se desplaza, el contenedor se puede enfocar con el teclado (y se anuncia como
 * región con el título de la tabla); si entra, no suma una parada de tabulación de más.
 */
function useScrolls<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    check();
    if (typeof ResizeObserver === "undefined") return; // sin soporte, se mide solo al montar
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, scrolls] as const;
}

type TableBlock = Extract<BookBlock, { type: "table" }>;

/**
 * Encabezados agrupados: los de `columnGroups` (cualquier tramo de columnas) o el `group` de la Tabla 5-2 (de
 * `from` al final). Los que no son válidos para estas columnas se ignoran.
 */
function columnGroupsOf(block: TableBlock): { title: string | null; from: number; to: number }[] {
  const n = block.columns.length;
  const raw = block.columnGroups?.length
    ? block.columnGroups
    : block.group
      ? [{ title: block.group.title, from: block.group.from, to: n - 1 }]
      : [];
  const valid = raw.filter((g) => g.from >= 0 && g.to >= g.from && g.to < n).sort((a, b) => a.from - b.from);
  return valid.filter((g, i) => i === 0 || g.from > valid[i - 1].to);
}

function TableHead({ block, cell }: { block: TableBlock; cell: string }) {
  const groups = columnGroupsOf(block);
  if (!groups.length) {
    return (
      <tr>
        {block.columns.map((c, i) => (
          <th key={i} scope="col" className={`${cell} align-bottom`}>{c}</th>
        ))}
      </tr>
    );
  }
  const groupAt = (i: number) => groups.find((g) => g.from <= i && i <= g.to);
  const top: ReactNode[] = [];
  block.columns.forEach((c, i) => {
    const g = groupAt(i);
    if (!g) {
      // Las columnas sin grupo ocupan las dos filas del encabezado.
      top.push(<th key={i} scope="col" rowSpan={2} className={`${cell} align-bottom`}>{c}</th>);
    } else if (g.from === i) {
      top.push(
        <th key={i} scope="colgroup" colSpan={g.to - g.from + 1} className={`${cell} border-b border-line text-center`}>
          {g.title}
        </th>
      );
    }
  });
  return (
    <>
      <tr>{top}</tr>
      <tr>
        {block.columns.map((c, i) =>
          groupAt(i) ? <th key={i} scope="col" className={`${cell} align-bottom`}>{c}</th> : null
        )}
      </tr>
    </>
  );
}

/** Primera celda de una fila de las tablas 6-4, 6-6 y 6-9: con su sangría y enlazada a sus objetos. */
function ItemsCell({ value, entry }: { value: string; entry: NonNullable<TableBlock["rowItems"]>[number] }) {
  const t = useTranslations("codex.type");
  const items = entry.items ?? [];
  const linkClass = "font-semibold text-moss-700 underline underline-offset-2 hover:text-moss-900";
  return (
    <span className={`block ${INDENT[Math.min(entry.level, 3)]}`}>
      {items.length === 1 ? (
        <Link href={ROUTES.pf.item(items[0].id)} className={linkClass}>{value}</Link>
      ) : (
        value
      )}
      {items.length > 1 ? (
        // Una fila que nombra varios objetos (las bardas, Mediana y Grande): un enlace por objeto.
        <span className="mt-0.5 block text-xs">
          <span className="sr-only">{t("rowItems")} </span>
          {items.map((it, i) => (
            <span key={it.id}>
              {i > 0 ? " · " : null}
              <Link href={ROUTES.pf.item(it.id)} className={linkClass}>{it.name}</Link>
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

function BlockTable({ block }: { block: TableBlock }) {
  const t = useTranslations("codex.type");
  const [ref, scrolls] = useScrolls<HTMLDivElement>();
  const cell = block.columns.length > WIDE ? "px-1.5 py-1.5" : "px-3 py-1.5";
  const rowGroupsAt = (r: number) => (block.rowGroups ?? []).filter((g) => g.row === r);
  return (
    <figure className="my-4">
      <div
        ref={ref}
        className="overflow-x-auto rounded border border-line"
        {...(scrolls ? { tabIndex: 0, role: "region", "aria-label": block.title ?? t("bookTable") } : {})}
      >
        <table className="w-full text-left text-sm">
          {block.title ? <caption className="bg-moss-50 px-3 py-2 text-left font-semibold text-ink">{block.title}</caption> : null}
          <thead className="bg-parchment text-xs uppercase tracking-wide text-ink-faint">
            <TableHead block={block} cell={cell} />
          </thead>
          <tbody>
            {block.rows.map((row, r) => {
              const feat = block.rowFeats?.[r];
              const items = block.rowItems?.[r];
              return (
                <Fragment key={r}>
                {rowGroupsAt(r).map((g, k) => (
                  // Apartado de la tabla ("Armas sencillas", y debajo "Armas ligeras cuerpo a cuerpo").
                  <tr key={`g${k}`} className="border-t border-line">
                    <th
                      scope="colgroup"
                      colSpan={block.columns.length}
                      className={g.level === 0 ? `${cell} bg-moss-50 font-semibold text-ink` : `${cell} font-semibold italic text-ink-soft`}
                    >
                      {g.text}
                    </th>
                  </tr>
                ))}
                <tr className="border-t border-line align-top">
                  {row.map((value, c) =>
                    c === 0 ? (
                      <th key={c} scope="row" className={`${cell} font-normal`}>
                        {feat ? (
                          // Sangría del libro: la dote sale de la de arriba (que es su prerrequisito).
                          <span className={`block ${INDENT[Math.min(feat.level, 3)]}`}>
                            {feat.level > 0 ? <span aria-hidden="true" className="mr-1 text-ink-faint">↳</span> : null}
                            {feat.id != null ? (
                              <Link href={ROUTES.pf.feat(feat.id)} className="font-semibold text-moss-700 underline underline-offset-2 hover:text-moss-900">
                                {value}
                              </Link>
                            ) : (
                              value
                            )}
                          </span>
                        ) : items ? (
                          <ItemsCell value={value} entry={items} />
                        ) : (
                          value
                        )}
                      </th>
                    ) : (
                      <td key={c} className={cell}>{value}</td>
                    )
                  )}
                </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {block.notes.length ? (
        <figcaption className="mt-1.5 text-xs text-ink-soft">
          {block.notes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </figcaption>
      ) : null}
    </figure>
  );
}

/**
 * Texto de un libro en bloques (los capítulos de habilidades, dotes y equipo del libro básico). Los títulos del bloque van un
 * nivel debajo de la sección que los contiene (`headingLevel`), para no romper el orden de los títulos.
 */
export function BookBlocks({ blocks, headingLevel = 3 }: { blocks: BookBlock[]; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const hasMain = blocks.some((b) => b.type === "h" && b.level === 1);
  return (
    <div>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return <Paragraph key={i} text={b.text} label={b.label} />;
          case "h":
            // Un apartado dentro de uno principal (capítulo 6) va un nivel más abajo.
            if (b.level === 2 && hasMain) {
              const Sub = headingLevel === 2 ? "h3" : "h4";
              return (
                <Sub key={i} className={`mb-2 mt-5 font-semibold first:mt-0 ${headingLevel === 2 ? "text-lg" : "text-base"}`}>
                  {b.text}
                </Sub>
              );
            }
            return (
              <Heading key={i} className={`mb-2 mt-6 font-semibold first:mt-0 ${headingLevel === 2 ? "text-xl" : "text-lg"}`}>
                {b.text}
              </Heading>
            );
          case "list":
            return (
              <ul key={i} className="prose-rules mb-3 list-disc pl-6 text-[1.05rem]">
                {b.items.map((x, j) => (
                  <li key={j}>{x}</li>
                ))}
              </ul>
            );
          case "table":
            return <BlockTable key={i} block={b} />;
        }
      })}
    </div>
  );
}
