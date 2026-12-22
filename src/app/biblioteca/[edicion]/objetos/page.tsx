import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("items", props);
}

/** Objetos de una edición (Codex): armas, armaduras, equipo y objetos mágicos. */
export default function ObjetosPage(props: EditionParams) {
  return <CodexListPage kind="items" {...props} />;
}
