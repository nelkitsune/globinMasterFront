import type { Metadata } from "next";
import { TypeItemPage, typeItemMetadata, type TypeItemProps } from "@/components/codex/typeItemPage";

export function generateMetadata(props: TypeItemProps): Promise<Metadata> {
  return typeItemMetadata("races", props);
}

/** Ficha de raza (Codex). */
export default function RazaPage(props: TypeItemProps) {
  return <TypeItemPage kind="races" {...props} />;
}
