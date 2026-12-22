import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("templates", props);
}

/** Plantillas de monstruo (Codex). */
export default function PlantillasPage(props: EditionParams) {
  return <CodexListPage kind="templates" {...props} />;
}
