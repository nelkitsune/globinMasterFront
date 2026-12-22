import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("tables", props);
}

/** Tablas de tiradas de equipo y tesoro (Codex). */
export default function TablasPage(props: EditionParams) {
  return <CodexListPage kind="tables" {...props} />;
}
