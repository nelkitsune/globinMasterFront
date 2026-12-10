"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { getCampaignById } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { ROUTES, type ToolId } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import { BrandMark } from "@/components/layout/BrandMark";
import { useCampaignParam } from "@/components/initiative/IniciativaTool";
import { TOOLS, useToolTitle } from "./tools";

/**
 * Herramienta en una ventana independiente del navegador. Comparte la sesión con la ventana
 * principal por la cookie (mismo origen) y valida sus permisos sola: si la principal se cierra,
 * sigue funcionando. ?campana= solo da contexto; el backend decide qué se puede ver.
 */
export function ToolWindowPage({ tool }: { tool: ToolId }) {
  const t = useTranslations("nav");
  const campaignId = useCampaignParam();
  const enabled = useAuthStore((s) => s.hydrated && s.isAuthenticated) && campaignId !== null;
  // Solo para el título: si no hay permiso, el nombre no llega y el gestor muestra el aviso.
  const campaign = useAsync(() => getCampaignById(campaignId ?? 0), [campaignId], { enabled });
  const title = useToolTitle(tool, campaign.data?.name);

  useEffect(() => {
    document.title = `${title} · Goblin Master`;
  }, [title]);

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-4 flex items-center gap-3 border-b border-line pb-3">
        <Link href={ROUTES.home} target="_blank" aria-label={t("home")} className="shrink-0">
          <BrandMark className="text-moss-700" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate font-display text-xl font-bold">{title}</h1>
      </header>
      {TOOLS[tool].render({ campaignId, embedded: true })}
    </div>
  );
}
