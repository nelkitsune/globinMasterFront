import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LoadingState } from "@/components/ui";
import { DicePage } from "@/components/dice/DicePage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("toolsPage");
  return { title: t("dice.title") };
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingState />}>
      <DicePage />
    </Suspense>
  );
}
