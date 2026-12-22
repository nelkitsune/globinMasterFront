import type { Metadata } from "next";
import { TypeItemPage, typeItemMetadata, type TypeItemProps } from "@/components/codex/typeItemPage";

export function generateMetadata(props: TypeItemProps): Promise<Metadata> {
  return typeItemMetadata("tables", props);
}

/** Ficha de tabla (Codex). */
export default function TablaPage(props: TypeItemProps) {
  return <TypeItemPage kind="tables" {...props} />;
}
