import type { Metadata } from "next";
import { TypeItemPage, typeItemMetadata, type TypeItemProps } from "@/components/codex/typeItemPage";

export function generateMetadata(props: TypeItemProps): Promise<Metadata> {
  return typeItemMetadata("classes", props);
}

/** Ficha de clase (Codex). */
export default function ClasePage(props: TypeItemProps) {
  return <TypeItemPage kind="classes" {...props} />;
}
