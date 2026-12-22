import type { Metadata } from "next";
import { TypeItemPage, typeItemMetadata, type TypeItemProps } from "@/components/codex/typeItemPage";

export function generateMetadata(props: TypeItemProps): Promise<Metadata> {
  return typeItemMetadata("items", props);
}

/** Ficha de objeto (Codex). */
export default function ObjetoPage(props: TypeItemProps) {
  return <TypeItemPage kind="items" {...props} />;
}
