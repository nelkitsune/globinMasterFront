"use client";

import { useTranslations } from "next-intl";
import { Icon, type IconName } from "@/components/ui";
import type { ToolId } from "@/lib/routes";
import { ToolLaunchButtons } from "@/components/workspace/ToolLaunchButtons";

/**
 * Herramientas de mesa con el contexto de la campaña. Los jugadores ven el gestor de tiradas; la
 * iniciativa es del director.
 */
export function CampaignTools({ campaignId, campaignName, isOwner }: { campaignId: number; campaignName: string; isOwner: boolean }) {
  const t = useTranslations("campaigns");
  const tt = useTranslations("toolsPage");
  const tools: Array<{ id: ToolId; icon: IconName; key: "initiative" | "dice" }> = isOwner
    ? [{ id: "initiative", icon: "swords", key: "initiative" }, { id: "dice", icon: "dice", key: "dice" }]
    : [{ id: "dice", icon: "dice", key: "dice" }];
  return (
    <section aria-labelledby="herramientas-campana" className="mb-6 rounded-[var(--radius-card)] border border-line bg-paper p-4 sm:p-5">
      <h2 id="herramientas-campana" className="text-xl font-bold">{t("toolsTitle")}</h2>
      <p className="mt-1 text-sm text-ink-faint">{isOwner ? t("toolsNote") : t("toolsNotePlayer")}</p>
      <ul className="mt-4 flex flex-col gap-3">
        {tools.map((tool) => (
          <li key={tool.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <p className="flex items-center gap-2 font-semibold sm:w-52">
              <Icon name={tool.icon} size={18} className="text-moss-700" />
              {tt(`${tool.key}.title`)}
            </p>
            <ToolLaunchButtons tool={tool.id} campaignId={campaignId} campaignName={campaignName} size="sm" />
          </li>
        ))}
      </ul>
    </section>
  );
}
