import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SystemPage } from "@/components/codex/SystemPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("codex");
  return { title: t("systems.dnd") };
}

/**
 * Portada de D&D: las ediciones de 5e. Todavía sin contenido oficial (solo el SRD se podría cargar);
 * cada lista muestra el contenido casero del usuario de esa edición.
 */
export default function DndPage() {
  return <SystemPage system="dnd" />;
}
