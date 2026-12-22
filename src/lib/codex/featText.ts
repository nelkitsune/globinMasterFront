import type { BookBlock, BookTable, FeatBookTable, FeatTextField } from "@/types/codex";

function asBlock(t: BookTable): BookBlock {
  return {
    type: "table",
    title: t.title,
    columns: t.columns,
    rows: t.rows,
    notes: t.notes ?? [],
    group: t.group ?? null,
    columnGroups: t.columnGroups ?? null,
  };
}

/** Párrafos de un campo de texto: el importador los separa con un renglón en blanco. */
export function paragraphsOf(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Bloques de un texto con las tablas del libro que van adentro, o null si no hay tablas (entonces se muestra
 * como texto, igual que siempre). Cada tabla va después del párrafo `afterParagraph`; si ese párrafo no existe
 * (el texto es de otro idioma o cambió), va al final, para no perderla.
 */
export function textWithTables(
  text: string | null | undefined,
  tables: (BookTable & { afterParagraph: number })[] | null | undefined
): BookBlock[] | null {
  const mine = tables ?? [];
  if (!mine.length) return null;
  const paragraphs = paragraphsOf(text);
  const blocks: BookBlock[] = [];
  paragraphs.forEach((p, i) => {
    blocks.push({ type: "p", text: p });
    blocks.push(...mine.filter((t) => t.afterParagraph === i).map(asBlock));
  });
  blocks.push(...mine.filter((t) => t.afterParagraph < 0 || t.afterParagraph >= paragraphs.length).map(asBlock));
  return blocks;
}

/** Bloques de un campo de una dote con las tablas del libro que van en ese campo (V78), o null si no tiene. */
export function featFieldBlocks(
  text: string | null | undefined,
  tables: FeatBookTable[] | null | undefined,
  field: FeatTextField
): BookBlock[] | null {
  return textWithTables(text, (tables ?? []).filter((t) => t.field === field));
}
