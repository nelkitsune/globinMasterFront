import type { Metadata } from "next";
import { TypeItemPage, typeItemMetadata, type TypeItemProps } from "@/components/codex/typeItemPage";

export function generateMetadata(props: TypeItemProps): Promise<Metadata> {
  return typeItemMetadata("skills", props);
}

/** Ficha de habilidad (Codex). */
export default function HabilidadPage(props: TypeItemProps) {
  return <TypeItemPage kind="skills" {...props} />;
}
