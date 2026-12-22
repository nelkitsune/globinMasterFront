import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SystemPage } from "@/components/codex/SystemPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("codex");
  return { title: t("systems.pathfinder") };
}

/** Portada de Pathfinder: sus ediciones (1.ª y 2.ª Remaster) con conjuros, dotes y reglas. */
export default function PathfinderPage() {
  return <SystemPage system="pathfinder" />;
}
