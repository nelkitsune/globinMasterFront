import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LoadingState } from "@/components/ui";
import { IniciativaPage } from "@/components/initiative/IniciativaPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("initiative");
  return { title: t("title") };
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingState />}>
      <IniciativaPage />
    </Suspense>
  );
}
