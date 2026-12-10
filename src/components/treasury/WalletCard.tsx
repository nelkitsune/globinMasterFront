"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, Card, Icon } from "@/components/ui";
import { ROUTES } from "@/lib/routes";
import { walletLabel } from "@/lib/treasury/coins";
import type { OperationMode } from "@/lib/treasury/operations";
import type { Wallet } from "@/types/treasury";
import { CoinDisplay, GoldEquivalent } from "./CoinDisplay";
import { useModeLabel } from "./MovementDialog";
import { WalletBadges } from "./WalletBadges";

type Props = {
  campaignId: number;
  wallet: Wallet;
  modes: OperationMode[];
  onOperate: (mode: OperationMode) => void;
};

/** Un monedero en el resumen de la tesorería. */
export function WalletCard({ campaignId, wallet: w, modes, onOperate }: Props) {
  const t = useTranslations("treasury.card");
  const name = walletLabel(w) || t("unnamed");
  const href = w.balance ? ROUTES.campaignWallet(campaignId, w.id) : null;
  const modeLabel = useModeLabel(w.kind);
  const quick = modes.includes("DEPOSIT") || modes.includes("WITHDRAWAL");
  const rest = modes.filter((m) => m !== "DEPOSIT" && m !== "WITHDRAWAL");

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="min-w-0">
        <h3 className="truncate text-lg font-semibold">
          {href ? (
            <Link href={href} className="hover:text-moss-700 hover:underline">{name}</Link>
          ) : (
            name
          )}
        </h3>
        <div className="mt-1.5"><WalletBadges wallet={w} /></div>
      </div>
      <div className="flex-1">
        {w.balance ? (
          <>
            <CoinDisplay coins={w.balance} emptyLabel={t("empty")} />
            <GoldEquivalent coins={w.balance} className="mt-1 block" />
          </>
        ) : (
          <p className="flex items-center gap-1.5 text-sm text-ink-faint">
            <Icon name="lock" size={16} /> {t("privateBalance")}
          </p>
        )}
      </div>
      {modes.length > 0 ? (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          {modes.includes("DEPOSIT") ? <Button size="sm" variant="secondary" icon="plus" onClick={() => onOperate("DEPOSIT")} aria-label={t("depositIn", { name })}>{t("deposit")}</Button> : null}
          {modes.includes("WITHDRAWAL") ? <Button size="sm" variant="secondary" icon="minus" onClick={() => onOperate("WITHDRAWAL")} aria-label={t("withdrawFrom", { name })}>{t("withdraw")}</Button> : null}
          {quick ? (
            rest.length > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => onOperate(rest[0])} aria-label={t("moreFor", { name })}>
                {t("more")}
              </Button>
            ) : null
          ) : (
            // Sin ingreso ni gasto (un fondo, para el jugador): cada acción con su nombre.
            rest.map((m) => (
              <Button key={m} size="sm" variant="secondary" onClick={() => onOperate(m)}>{modeLabel(m)}</Button>
            ))
          )}
        </div>
      ) : null}
    </Card>
  );
}
