import type { Metadata } from "next";
import { CodexListPage, codexListMetadata, type EditionParams } from "@/components/codex/codexPage";

export function generateMetadata(props: EditionParams): Promise<Metadata> {
  return codexListMetadata("races", props);
}

/** Razas de una edición (Codex). */
export default function RazasPage(props: EditionParams) {
  return <CodexListPage kind="races" {...props} />;
}
