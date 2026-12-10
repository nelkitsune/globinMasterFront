"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui";
import type { Wallet } from "@/types/treasury";

/** Etiquetas de un monedero: de quién es, quién lo ve y si está congelado. */
export function WalletBadges({ wallet: w }: { wallet: Wallet }) {
  const t = useTranslations("treasury.badges");
  return (
    <div className="flex flex-wrap gap-1.5">
      {w.kind === "ENTITY" ? <Badge tone="brass">{t("fund")}</Badge> : w.npc ? <Badge tone="brass">{t("npc")}</Badge> : null}
      {w.mine ? <Badge tone="moss">{t("mine")}</Badge> : null}
      {w.playerUsername && !w.mine ? <Badge>{t("player", { name: w.playerUsername })}</Badge> : null}
      <Badge>{w.visibility === "PARTY" ? t("party") : t("private")}</Badge>
      {w.frozen ? <Badge tone="blood">{w.kind === "ENTITY" ? t("archived") : t("frozen")}</Badge> : null}
    </div>
  );
}
