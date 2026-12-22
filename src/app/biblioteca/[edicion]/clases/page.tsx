import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("classes", props);
}

/** Clases de una edición (Codex): de personaje, de PNJ, caminos míticos y compañeros. */
export default function ClasesPage(props: EditionParams) {
  return <CodexListPage kind="classes" {...props} />;
}
