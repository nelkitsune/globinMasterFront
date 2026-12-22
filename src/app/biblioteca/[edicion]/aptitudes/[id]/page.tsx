import type { Metadata } from "next";
import { TypeItemPage, typeItemMetadata, type TypeItemProps } from "@/components/codex/typeItemPage";

export function generateMetadata(props: TypeItemProps): Promise<Metadata> {
  return typeItemMetadata("abilities", props);
}

/** Ficha de aptitud (Codex). */
export default function AptitudPage(props: TypeItemProps) {
  return <TypeItemPage kind="abilities" {...props} />;
}
