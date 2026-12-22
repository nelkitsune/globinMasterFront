import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("abilities", props);
}

/** Aptitudes de clase, de plantilla y de monstruo (Codex). */
export default function AptitudesPage(props: EditionParams) {
  return <CodexListPage kind="abilities" {...props} />;
}
