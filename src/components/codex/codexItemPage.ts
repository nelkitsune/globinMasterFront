import { notFound, permanentRedirect } from "next/navigation";
import { editionByCode, editionBySlug, type CodexKind, type EditionInfo } from "@/lib/codex/editions";
import { ROUTES } from "@/lib/routes";
import type { EditionCode } from "@/types/content";

/**
 * Controla la edición de una ficha: un slug desconocido da 404, y una ficha de otra edición redirige a
 * su ruta (un enlace nunca muestra un contenido bajo otro sistema).
 */
export function checkItemEdition(slug: string, kind: CodexKind, id: number, actual: EditionCode | undefined): EditionInfo {
  const edition = editionBySlug(slug);
  if (!edition) notFound();
  if (actual && actual !== edition.code) {
    const target = editionByCode(actual);
    if (target) permanentRedirect(ROUTES.codex.item(target.slug, kind, id));
  }
  return edition;
}
