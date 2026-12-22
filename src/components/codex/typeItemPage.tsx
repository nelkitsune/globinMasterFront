import type { Metadata } from "next";
import { cache } from "react";
import { getTranslations } from "next-intl/server";
import { metaDescription, parseId, serverGet } from "@/lib/serverApi";
import type { CodexTypeKind } from "@/lib/codex/editions";
import type { CodexTypeDetail } from "@/types/codex";
import { checkItemEdition } from "./codexItemPage";
import { TypeView } from "./TypeView";

/** Parámetros de las fichas /biblioteca/[edicion]/<tipo>/[id]. */
export type TypeItemProps = { params: Promise<{ edicion: string; id: string }> };

/** Una sola petición por render, compartida entre la página y los metadatos. */
const load = cache((kind: CodexTypeKind, id: number) => serverGet<CodexTypeDetail<CodexTypeKind>>(`/api/codex/${kind}/${id}`));

export async function typeItemMetadata(kind: CodexTypeKind, { params }: TypeItemProps): Promise<Metadata> {
  const id = parseId((await params).id);
  const detail = id ? await load(kind, id) : undefined;
  if (!detail) return {};
  const t = await getTranslations("codex");
  return {
    title: `${detail.item.head.name} · ${t(`kinds.${kind}`)}`,
    description: metaDescription(detail.description),
  };
}

/**
 * Ficha de un tipo de PF1 completo: se trae en el servidor para que el texto llegue en el HTML. Un slug
 * desconocido da 404 y una ficha de otra edición redirige a su ruta.
 */
export async function TypeItemPage({ kind, params }: { kind: CodexTypeKind } & TypeItemProps) {
  const { edicion, id: raw } = await params;
  const id = parseId(raw) ?? 0;
  const detail = id ? await load(kind, id) : undefined;
  checkItemEdition(edicion, kind, id, detail?.item.head.edition);
  return <TypeView kind={kind} id={id} slug={edicion} initial={detail} />;
}
