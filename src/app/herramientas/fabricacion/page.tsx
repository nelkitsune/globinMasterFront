import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LoadingState } from "@/components/ui";
import { CraftingPage } from "@/components/crafting/CraftingPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("toolsPage");
  return { title: t("crafting.title") };
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingState />}>
      <CraftingPage />
    </Suspense>
  );
}
