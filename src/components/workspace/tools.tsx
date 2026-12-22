"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { ToolId } from "@/lib/routes";
import type { IconName } from "@/components/ui";
import { IniciativaTool } from "@/components/initiative/IniciativaTool";
import { DiceTool } from "@/components/dice/DiceTool";
import { CraftingTool } from "@/components/crafting/CraftingTool";

type ToolDefinition = {
  icon: IconName;
  /** Clave en toolsPage. */
  titleKey: "initiative.title" | "dice.title" | "crafting.title";
  render: (props: { campaignId: number | null; embedded: boolean }) => ReactNode;
};

/**
 * Herramientas que se abren en ventanas. Para sumar una nueva: su ToolId en routes.ts, su página
 * en /herramientas y en /ventana, y una entrada acá. El gestor de ventanas no cambia.
 */
export const TOOLS: Record<ToolId, ToolDefinition> = {
  initiative: {
    icon: "swords",
    titleKey: "initiative.title",
    render: ({ campaignId, embedded }) => <IniciativaTool campaignId={campaignId} embedded={embedded} />,
  },
  dice: {
    icon: "dice",
    titleKey: "dice.title",
    render: ({ campaignId, embedded }) => <DiceTool campaignId={campaignId} embedded={embedded} />,
  },
  crafting: {
    icon: "hammer",
    titleKey: "crafting.title",
    render: ({ campaignId, embedded }) => <CraftingTool campaignId={campaignId} embedded={embedded} />,
  },
};

/** Título de la herramienta, con la campaña si la hay. */
export function useToolTitle(tool: ToolId, campaignName?: string | null) {
  const t = useTranslations("toolsPage");
  const tw = useTranslations("windows");
  const title = t(TOOLS[tool].titleKey);
  return campaignName ? tw("withCampaign", { tool: title, campaign: campaignName }) : title;
}
