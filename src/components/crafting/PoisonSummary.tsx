"use client";

import { useTranslations } from "next-intl";
import { DataItem } from "@/components/ui";
import type { CraftPoisonInfo } from "@/types/crafting";

/** Datos del veneno en el resultado (R-VEN): forma de exposición, CD de Fortaleza y riesgo de exponerse. */
export function PoisonSummary({ poison }: { poison: CraftPoisonInfo }) {
  const tp = useTranslations("crafting.poison");
  return (
    <dl className="grid gap-4 rounded-[var(--radius-card)] border border-line bg-vellum p-4 sm:grid-cols-3">
      <DataItem label={tp("delivery")}>{poison.deliveryName}</DataItem>
      <DataItem label={tp("fortDc")}>{poison.fortDc}</DataItem>
      <DataItem label={tp("exposure")}>
        {poison.exposureFaces > 0 ? tp("exposureFaces", { n: poison.exposureFaces }) : tp("noExposure")}
      </DataItem>
    </dl>
  );
}
