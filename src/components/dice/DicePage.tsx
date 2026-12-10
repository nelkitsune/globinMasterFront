"use client";

import { useTranslations } from "next-intl";
import { getCampaignById } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import { PageHeader } from "@/components/ui";
import { ToolLaunchButtons } from "@/components/workspace/ToolLaunchButtons";
import { useCampaignParam } from "@/components/initiative/IniciativaTool";
import { DiceTool } from "./DiceTool";

/** /herramientas/tiradas, con o sin ?campana=. */
export function DicePage() {
  const t = useTranslations("toolsPage");
  const td = useTranslations("dice");
  const tc = useTranslations("campaigns");
  const campaignId = useCampaignParam();
  const enabled = useAuthStore((s) => s.hydrated && s.isAuthenticated) && campaignId !== null;
  const campaign = useAsync(() => getCampaignById(campaignId ?? 0), [campaignId], { enabled });

  return (
    <>
      <PageHeader
        title={t("dice.title")}
        description={campaignId ? undefined : td("description")}
        back={campaignId ? { href: ROUTES.campaign(campaignId), label: campaign.data?.name ?? tc("title") } : { href: ROUTES.tools.index, label: t("title") }}
        actions={<ToolLaunchButtons tool="dice" campaignId={campaignId} campaignName={campaign.data?.name} hidePageLink size="sm" />}
      />
      <DiceTool campaignId={campaignId} />
    </>
  );
}
