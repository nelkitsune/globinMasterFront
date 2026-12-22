import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui";
import { editionBySlug, kindsOf, type CodexKind } from "@/lib/codex/editions";
import { CodexListView } from "./CodexListView";

/** Parámetros de las rutas /biblioteca/[edicion]/… */
export type EditionParams = { params: Promise<{ edicion: string }> };

/** Título "Conjuros · Pathfinder · 1.ª edición". Una edición desconocida no tiene metadatos. */
export async function codexListMetadata(kind: CodexKind, { params }: EditionParams): Promise<Metadata> {
  const edition = editionBySlug((await params).edicion);
  if (!edition) return {};
  const t = await getTranslations("codex");
  return { title: `${t(`kinds.${kind}`)} · ${t(`editions.${edition.code}`)}`, description: t(`descriptions.${kind}`) };
}

/**
 * Página de lista del Codex. La lista lee la URL (useSearchParams), así que va dentro de Suspense.
 * Un slug que no es una edición de la biblioteca, o un tipo que la edición no tiene, da 404.
 */
export async function CodexListPage({ kind, params }: { kind: CodexKind } & EditionParams) {
  const slug = (await params).edicion;
  const edition = editionBySlug(slug);
  // Los tipos de PF1 completo (objetos, clases…) solo existen en PF1.
  if (!edition || !kindsOf(edition.code).includes(kind)) notFound();
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <CodexListView slug={slug} kind={kind} />
    </Suspense>
  );
}
