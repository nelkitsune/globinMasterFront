"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui";
import type { ToolId } from "@/lib/routes";
import { ToolLaunchButtons } from "@/components/workspace/ToolLaunchButtons";

/**
 * Herramientas de mesa con el contexto de la campaña. Los jugadores ven el gestor de tiradas; la
 * iniciativa es del director. Con `bare` es la franja inferior de la cabecera de la campaña (sin
 * tarjeta propia).
 */
export function CampaignTools({ campaignId, campaignName, isOwner, bare = false }: { campaignId: number; campaignName: string; isOwner: boolean; bare?: boolean }) {
  const t = useTranslations("campaigns");
  const tt = useTranslations("toolsPage");
  const tools: Array<{ id: ToolId; icon: IconName; key: "initiative" | "dice" }> = isOwner
    ? [{ id: "initiative", icon: "swords", key: "initiative" }, { id: "dice", icon: "dice", key: "dice" }]
    : [{ id: "dice", icon: "dice", key: "dice" }];
  return (
    <section
      aria-labelledby="herramientas-campana"
      className={cn(
        bare ? "border-t border-line bg-parchment/40 px-4 py-3 sm:px-6 sm:py-4" : "mb-6 rounded-[var(--radius-card)] border border-line bg-paper p-4 sm:p-5"
      )}
    >
      <h2 id="herramientas-campana" className={bare ? "text-sm font-semibold uppercase tracking-wide text-ink-faint" : "text-xl font-bold"}>
        {t("toolsTitle")}
      </h2>
      <ul className={cn("flex flex-col", bare ? "mt-2 gap-2 sm:mt-3 sm:gap-3 lg:flex-row lg:flex-wrap lg:gap-x-8" : "mt-4 gap-3")}>
        {tools.map((tool) => (
          <li key={tool.id} className={cn("flex flex-col sm:flex-row sm:items-center sm:gap-4", bare ? "gap-1.5" : "gap-2")}>
            <p className={cn("flex items-center gap-2 font-semibold", bare ? "sm:w-48 lg:w-auto" : "sm:w-52")}>
              <Icon name={tool.icon} size={18} className="text-moss-700" />
              {tt(`${tool.key}.title`)}
            </p>
            <ToolLaunchButtons tool={tool.id} campaignId={campaignId} campaignName={campaignName} size="sm" openVariant="secondary" />
          </li>
        ))}
      </ul>
      <p className={cn("text-sm text-ink-faint", bare ? "mt-3 hidden sm:block" : "mt-1")}>{isOwner ? t("toolsNote") : t("toolsNotePlayer")}</p>
    </section>
  );
}
