import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("spells", props);
}

/** Conjuros de una edición (Codex): filtros en el servidor y estado en la URL. */
export default function ConjurosPage(props: EditionParams) {
  return <CodexListPage kind="spells" {...props} />;
}
