import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("skills", props);
}

/** Habilidades (Codex, capítulo 4 del libro básico). */
export default function HabilidadesPage(props: EditionParams) {
  return <CodexListPage kind="skills" {...props} />;
}
