import type { Metadata } from "next";
import { TypeItemPage, typeItemMetadata, type TypeItemProps } from "@/components/codex/typeItemPage";

export function generateMetadata(props: TypeItemProps): Promise<Metadata> {
  return typeItemMetadata("templates", props);
}

/** Ficha de plantilla (Codex). */
export default function PlantillaPage(props: TypeItemProps) {
  return <TypeItemPage kind="templates" {...props} />;
}
