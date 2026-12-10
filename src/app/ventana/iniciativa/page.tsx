import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LoadingState } from "@/components/ui";
import { ToolWindowPage } from "@/components/workspace/ToolWindowPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("toolsPage");
  // Es una ventana auxiliar: no tiene sentido que la indexen.
  return { title: t("initiative.title"), robots: { index: false } };
}

/** Ventana independiente del navegador (sin barra ni pie). Ver ToolWindowPage. */
export default function Ventana() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ToolWindowPage tool="initiative" />
    </Suspense>
  );
}
