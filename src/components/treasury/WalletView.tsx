"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { getTreasury, setEntityWalletArchived, setWalletVisibility } from "@/api/treasuryApi";
import { Alert, BackLink, Button, ButtonLink, Card, ConfirmDialog, EmptyState, ErrorState, Field, Select, Skeleton, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { useTreasuryStream } from "@/hooks/useTreasuryStream";
import { getErrorMessage } from "@/lib/errors";
import { ROUTES } from "@/lib/routes";
import { walletLabel } from "@/lib/treasury/coins";
import { affectsWallet } from "@/lib/treasury/stream";
import { availableModes, type OperationMode } from "@/lib/treasury/operations";
import type { Wallet, WalletVisibility } from "@/types/treasury";
import { CoinDisplay, GoldEquivalent } from "./CoinDisplay";
import { EntityWalletDialog } from "./EntityWalletDialog";
import { LiveIndicator } from "./LiveIndicator";
import { MovementDialog, useModeLabel } from "./MovementDialog";
import { MovementHistory } from "./MovementHistory";
import { TheftDialog } from "./TheftDialog";
import { WalletBadges } from "./WalletBadges";

/** Un monedero: saldo, acciones, visibilidad y su historial. */
export function WalletView({ campaignId, walletId }: { campaignId: number; walletId: number }) {
  const t = useTranslations("treasury.wallet");
  const summary = useAsync(() => getTreasury(campaignId), [campaignId]);
  const [operation, setOperation] = useState<OperationMode | null>(null);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [historyKey, setHistoryKey] = useState(0);
  const [liveKey, setLiveKey] = useState(0);
  const live = useTreasuryStream(campaignId, (events) => {
    if (!affectsWallet(events, walletId)) return;
    summary.reload();
    setLiveKey((k) => k + 1);
  });
  const back = ROUTES.campaign(campaignId, "tesoreria");

  const s = summary.data;
  const wallet = s ? [...s.characterWallets, ...s.entityWallets].find((w) => w.id === walletId) : undefined;
  const modeLabel = useModeLabel(wallet?.kind ?? "CHARACTER");

  if (summary.loading && !s) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-40" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (summary.status === 404 || summary.status === 403 || (s && (!wallet || !wallet.balance))) {
    return (
      <EmptyState
        icon="coins"
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={<ButtonLink href={back}>{t("back")}</ButtonLink>}
        className="my-12"
      />
    );
  }
  if (summary.error || !s || !wallet || !wallet.balance) return <ErrorState message={summary.error ?? t("loadError")} onRetry={summary.reload} />;

  const refresh = () => {
    summary.reload();
    setHistoryKey((k) => k + 1);
  };
  const replaceWallet = (next: Wallet) =>
    summary.setData((prev) =>
      prev
        ? {
            ...prev,
            characterWallets: prev.characterWallets.map((w) => (w.id === next.id ? next : w)),
            entityWallets: prev.entityWallets.map((w) => (w.id === next.id ? next : w)),
          }
        : (prev as never)
    );

  const modes = availableModes(wallet, s);

  const changeVisibility = async (visibility: WalletVisibility) => {
    setBusy(true);
    try {
      replaceWallet(await setWalletVisibility(campaignId, wallet.id, visibility));
      toast.success(visibility === "PARTY" ? t("nowParty") : t("nowPrivate"));
    } catch (err) {
      toast.error(getErrorMessage(err, t("visibilityError")));
    } finally {
      setBusy(false);
    }
  };

  const toggleArchived = async () => {
    setBusy(true);
    try {
      await setEntityWalletArchived(campaignId, wallet.id, wallet.active);
      toast.success(wallet.active ? t("archived") : t("restored"));
      setArchiving(false);
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, t("archiveError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <BackLink href={back} label={t("back")} />
      <Card className="mb-8 p-5 sm:p-7">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <WalletBadges wallet={wallet} />
              <LiveIndicator status={live} />
            </div>
            <h1 className="mt-2 text-3xl font-bold break-words sm:text-4xl">{walletLabel(wallet)}</h1>
            {wallet.description ? <p className="mt-1 text-ink-soft">{wallet.description}</p> : null}
            <div className="mt-4">
              <p className="text-sm font-semibold text-ink-soft">{t("balance")}</p>
              <p className="mt-1"><CoinDisplay coins={wallet.balance} size="lg" emptyLabel={t("empty")} /></p>
              <GoldEquivalent coins={wallet.balance} className="mt-1 block" />
            </div>
          </div>
          <div className="flex flex-col gap-3 lg:w-72">
            {wallet.canEditVisibility && !s.readOnly ? (
              <Field label={t("visibility")} hint={wallet.visibility === "PARTY" ? t("partyHint") : t("privateHint")}>
                {(p) => (
                  <Select id={p.id} aria-describedby={p.describedBy} value={wallet.visibility} disabled={busy} onChange={(e) => changeVisibility(e.target.value as WalletVisibility)}>
                    <option value="PRIVATE">{t("private")}</option>
                    <option value="PARTY">{t("party")}</option>
                  </Select>
                )}
              </Field>
            ) : null}
            {wallet.canManage ? (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon="edit" onClick={() => setEditing(true)}>{t("edit")}</Button>
                <Button size="sm" variant={wallet.active ? "danger" : "secondary"} icon="archive" onClick={() => (wallet.active ? setArchiving(true) : toggleArchived())} loading={busy && !wallet.active}>
                  {wallet.active ? t("archive") : t("restore")}
                </Button>
              </div>
            ) : null}
          </div>
        </header>

        {wallet.frozen ? (
          <Alert tone="warning" className="mt-5">{wallet.kind === "ENTITY" ? t("archivedNotice") : t("frozenNotice")}</Alert>
        ) : s.readOnly ? (
          <Alert tone="info" className="mt-5">{t("readOnly")}</Alert>
        ) : null}

        {modes.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-5">
            {modes.map((m) => (
              <Button key={m} size="sm" variant={m === "DEPOSIT" ? "primary" : m === "THEFT" ? "danger" : "secondary"} icon={m === "THEFT" ? "eyeOff" : undefined} onClick={() => setOperation(m)}>
                {modeLabel(m)}
              </Button>
            ))}
          </div>
        ) : null}
      </Card>

      {wallet.canSeeHistory ? (
        <MovementHistory campaignId={campaignId} summary={s} walletId={wallet.id} refreshKey={historyKey} liveKey={liveKey} onChanged={refresh} />
      ) : (
        <Alert tone="info">{t("noHistory")}</Alert>
      )}

      {operation === "THEFT" ? (
        <TheftDialog campaignId={campaignId} summary={s} wallet={wallet} onClose={() => setOperation(null)} onDone={refresh} />
      ) : operation ? (
        <MovementDialog campaignId={campaignId} summary={s} wallet={wallet} initialMode={operation} onClose={() => setOperation(null)} onDone={refresh} onTheft={() => setOperation("THEFT")} />
      ) : null}
      {editing ? <EntityWalletDialog campaignId={campaignId} wallet={wallet} onClose={() => setEditing(false)} onSaved={replaceWallet} /> : null}
      <ConfirmDialog
        open={archiving}
        title={t("archiveTitle")}
        description={t("archiveDescription")}
        confirmLabel={t("archive")}
        loading={busy}
        onConfirm={toggleArchived}
        onCancel={() => setArchiving(false)}
      />
    </div>
  );
}

