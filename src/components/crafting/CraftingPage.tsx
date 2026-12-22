"use client";

import { useTranslations } from "next-intl";
import { ROUTES } from "@/lib/routes";
import { PageHeader } from "@/components/ui";
import { ToolLaunchButtons } from "@/components/workspace/ToolLaunchButtons";
import { useCampaignParam } from "@/components/initiative/IniciativaTool";
import { CraftingTool } from "./CraftingTool";

/** /herramientas/fabricacion. */
export function CraftingPage() {
  const t = useTranslations("toolsPage");
  const tc = useTranslations("crafting");
  const campaignId = useCampaignParam();
  return (
    <>
      <PageHeader
        title={t("crafting.title")}
        description={tc("description")}
        back={{ href: ROUTES.tools.index, label: t("title") }}
        actions={<ToolLaunchButtons tool="crafting" campaignId={campaignId} hidePageLink size="sm" />}
      />
      <CraftingTool campaignId={campaignId} />
    </>
  );
}
