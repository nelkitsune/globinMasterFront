"use client";

import { useTranslations } from "next-intl";
import { getCampaignById } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import { PageHeader } from "@/components/ui";
import { ToolLaunchButtons } from "@/components/workspace/ToolLaunchButtons";
import { IniciativaTool, useCampaignParam } from "./IniciativaTool";

/** /herramientas/iniciativa, con o sin ?campana=. */
export function IniciativaPage() {
  const t = useTranslations("initiative");
  const tc = useTranslations("campaigns");
  const campaignId = useCampaignParam();
  const enabled = useAuthStore((s) => s.hydrated && s.isAuthenticated) && campaignId !== null;
  const campaign = useAsync(() => getCampaignById(campaignId ?? 0), [campaignId], { enabled });

  return (
    <>
      <PageHeader
        title={t("title")}
        description={campaignId ? undefined : t("description")}
        back={campaignId ? { href: ROUTES.campaign(campaignId), label: campaign.data?.name ?? tc("title") } : undefined}
        actions={<ToolLaunchButtons tool="initiative" campaignId={campaignId} campaignName={campaign.data?.name} hidePageLink size="sm" />}
      />
      <IniciativaTool campaignId={campaignId} />
    </>
  );
}
