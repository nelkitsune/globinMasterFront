"use client";

import { useTranslations } from "next-intl";
import { Alert, Badge } from "@/components/ui";
import type { CampaignCalculation } from "@/types/craftingCampaign";
import { ConstructionView } from "./ConstructionView";

/**
 * Resumen de un cálculo hecho con un perfil: lo que se paga, el bonificador o la CD, si se usó el perfil y el bloque
 * «CONSTRUCCIÓN» comparado. Lo usan la revisión de una fabricación de campaña (Etapa 6) y el guardado de un diseño
 * sin campaña (Etapa 7, `personalLabel`: el perfil es propio y nadie lo verifica).
 */
export function CraftReview({ calc, chargeLabel, personalLabel }: {
  calc: CampaignCalculation;
  chargeLabel: string;
  personalLabel?: string;
}) {
  const t = useTranslations("crafting.campaign.new");
  const badge = !calc.profileUsed ? <Badge>{t("noProfileUsed")}</Badge>
    : personalLabel ? <Badge tone="moss">{personalLabel}</Badge>
    : <Badge tone={calc.profileVerified ? "moss" : "brass"}>{calc.profileVerified ? t("profileVerified") : t("profileUnverified")}</Badge>;
  return (
    <div aria-live="polite" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
        <dl className="flex flex-wrap gap-x-6 gap-y-1">
          <div><dt className="inline text-ink-faint">{chargeLabel} </dt><dd className="inline font-semibold">{calc.charge.text}</dd></div>
          {calc.mundane ? <div><dt className="inline text-ink-faint">{t("bonus")} </dt><dd className="inline font-semibold">{calc.mundane.checkBonus}</dd></div> : null}
          {calc.magic ? <div><dt className="inline text-ink-faint">{t("dc")} </dt><dd className="inline font-semibold">{calc.magic.dc}</dd></div> : null}
        </dl>
        <div>{badge}</div>
      </div>
      {calc.magic && !calc.magic.ready ? <Alert tone="warning">{t("notReady")}</Alert> : null}
      {calc.construction ? <ConstructionView construction={calc.construction} compared={calc.profileUsed} /> : null}
    </div>
  );
}
