"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ROUTES, type ToolId } from "@/lib/routes";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { openToolWindow } from "./openToolWindow";
import { useToolTitle } from "./tools";

type Props = {
  tool: ToolId;
  campaignId?: number | null;
  campaignName?: string;
  /** Sin el botón "En la página" (por ejemplo, si ya se está en esa página). */
  hidePageLink?: boolean;
  size?: "sm" | "md";
};

/**
 * Las tres formas de abrir una herramienta: en la página, en una ventana flotante dentro de la
 * app o en una ventana independiente del navegador. La ventana nueva se abre en el mismo clic
 * (si no, el navegador la bloquea); si igual la bloquea, se ofrece un link.
 */
export function ToolLaunchButtons({ tool, campaignId = null, campaignName, hidePageLink = false, size = "md" }: Props) {
  const tw = useTranslations("windows");
  const title = useToolTitle(tool, campaignName);
  const openFloating = useWorkspaceStore((s) => s.open);
  const [blocked, setBlocked] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={tw("launchLabel", { title })} className="flex flex-wrap gap-2">
        {hidePageLink ? null : (
          <ButtonLink href={ROUTES.tools.page(tool, campaignId)} variant="secondary" size={size} icon="play">
            {tw("openHere")}
          </ButtonLink>
        )}
        <Button variant="secondary" size={size} icon="window" onClick={() => openFloating(tool, campaignId, campaignName)}>
          {tw("openFloating")}
        </Button>
        <Button variant="secondary" size={size} icon="external" onClick={() => setBlocked(!openToolWindow(tool, campaignId))}>
          {tw("openWindow")}
        </Button>
      </div>
      {blocked ? (
        <Alert
          tone="warning"
          action={
            <Button size="sm" variant="ghost" onClick={() => setBlocked(false)}>{tw("dismiss")}</Button>
          }
        >
          <p>{tw("popupBlocked")}</p>
          <a href={ROUTES.window(tool, campaignId)} target="_blank" className="mt-1 inline-block font-semibold text-moss-700 underline">
            {tw("popupLink", { title })}
          </a>
        </Alert>
      ) : null}
    </div>
  );
}
