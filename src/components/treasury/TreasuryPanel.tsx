"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { getTreasury, updateTreasurySettings } from "@/api/treasuryApi";
import { Alert, Button, Card, Checkbox, EmptyState, ErrorState, Skeleton, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { useTreasuryStream } from "@/hooks/useTreasuryStream";
import { getErrorMessage } from "@/lib/errors";
import { availableModes, type OperationMode } from "@/lib/treasury/operations";
import type { TreasurySummary, Wallet } from "@/types/treasury";
import { CoinDisplay, GoldEquivalent } from "./CoinDisplay";
import { EntityWalletDialog } from "./EntityWalletDialog";
import { LiveIndicator } from "./LiveIndicator";
import { MovementDialog } from "./MovementDialog";
import { MovementHistory } from "./MovementHistory";
import { TheftDialog } from "./TheftDialog";
import { WalletCard } from "./WalletCard";

/** Pestaña "Tesorería" de una campaña: monederos de los personajes, fondos compartidos e historial. */
export function TreasuryPanel({ campaignId }: { campaignId: number }) {
  const t = useTranslations("treasury.panel");
  const summary = useAsync(() => getTreasury(campaignId), [campaignId]);
  const [operation, setOperation] = useState<{ wallet: Wallet; mode: OperationMode } | null>(null);
  const [creating, setCreating] = useState(false);
  const [historyKey, setHistoryKey] = useState(0);
  const [liveKey, setLiveKey] = useState(0);
  // Cualquier cambio que este usuario pueda ver: saldos y primera página del historial.
  const live = useTreasuryStream(campaignId, () => {
    summary.reload();
    setLiveKey((k) => k + 1);
  });

  const refresh = () => {
    summary.reload();
    setHistoryKey((k) => k + 1);
  };

  if (summary.loading && !summary.data) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-24" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36" />)}</div>
      </div>
    );
  }
  if (summary.error || !summary.data) return <ErrorState message={summary.error ?? t("loadError")} onRetry={summary.reload} />;
  const s = summary.data;

  const cards = (wallets: Wallet[]) => (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {wallets.map((w) => (
        <WalletCard key={w.id} campaignId={campaignId} wallet={w} modes={availableModes(w, s)} onOperate={(mode) => setOperation({ wallet: w, mode })} />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-8">
      {s.readOnly ? <Alert tone="info">{t("readOnly")}</Alert> : null}

      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-ink-soft">
            {s.viewerIsDm ? t("totalDm") : t("totalPlayer")}
            <LiveIndicator status={live} />
          </p>
          <p className="mt-1"><CoinDisplay coins={s.visibleTotal} size="lg" emptyLabel={t("noMoney")} /></p>
          <GoldEquivalent coins={s.visibleTotal} className="mt-1 block" />
        </div>
        {s.viewerIsDm && !s.readOnly ? <SettingsToggle campaignId={campaignId} summary={s} onChange={(next) => summary.setData(next)} /> : null}
      </Card>

      <section aria-labelledby="treasury-characters-title">
        <h2 id="treasury-characters-title" className="mb-3 text-xl font-semibold">{t("characters")}</h2>
        {s.characterWallets.length === 0 ? (
          <EmptyState icon="users" title={t("noCharacters")} description={t("noCharactersHint")} headingLevel={3} />
        ) : (
          cards(s.characterWallets)
        )}
      </section>

      <section aria-labelledby="treasury-funds-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="treasury-funds-title" className="text-xl font-semibold">{t("funds")}</h2>
            <p className="text-sm text-ink-faint">{t("fundsHint")}</p>
          </div>
          {s.viewerIsDm && !s.readOnly ? <Button icon="plus" onClick={() => setCreating(true)}>{t("newFund")}</Button> : null}
        </div>
        {s.entityWallets.length === 0 ? (
          <p className="text-sm text-ink-faint">{s.viewerIsDm ? t("noFundsDm") : t("noFunds")}</p>
        ) : (
          cards(s.entityWallets)
        )}
      </section>

      <MovementHistory campaignId={campaignId} summary={s} refreshKey={historyKey} liveKey={liveKey} onChanged={refresh} />

      {operation?.mode === "THEFT" ? (
        <TheftDialog campaignId={campaignId} summary={s} wallet={operation.wallet} onClose={() => setOperation(null)} onDone={refresh} />
      ) : operation ? (
        <MovementDialog
          campaignId={campaignId}
          summary={s}
          wallet={operation.wallet}
          initialMode={operation.mode}
          onClose={() => setOperation(null)}
          onDone={refresh}
          onTheft={() => setOperation({ wallet: operation.wallet, mode: "THEFT" })}
        />
      ) : null}
      {creating ? <EntityWalletDialog campaignId={campaignId} wallet={null} onClose={() => setCreating(false)} onSaved={refresh} /> : null}
    </div>
  );
}

function SettingsToggle({ campaignId, summary, onChange }: { campaignId: number; summary: TreasurySummary; onChange: (s: TreasurySummary) => void }) {
  const t = useTranslations("treasury.panel");
  const [saving, setSaving] = useState(false);
  const value = summary.settings.playersCanTransfer;

  const toggle = async () => {
    setSaving(true);
    try {
      const settings = await updateTreasurySettings(campaignId, !value);
      onChange({ ...summary, settings });
      toast.success(settings.playersCanTransfer ? t("transfersOn") : t("transfersOff"));
    } catch (err) {
      toast.error(getErrorMessage(err, t("settingsError")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Checkbox
      className="max-w-sm"
      label={t("playersCanTransfer")}
      description={t("playersCanTransferHint")}
      checked={value}
      disabled={saving}
      onChange={toggle}
    />
  );
}
