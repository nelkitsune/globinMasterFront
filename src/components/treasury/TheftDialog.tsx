"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { executeMovement, newIdempotencyKey, previewMovement } from "@/api/treasuryApi";
import { Alert, Button, Checkbox, Field, Input, Modal, Select, Spinner, Textarea, toast } from "@/components/ui";
import { useDebouncedValue } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { walletLabel } from "@/lib/treasury/coins";
import { buildTheftRequest, rollValue, theftTargets } from "@/lib/treasury/operations";
import type { CoinsInput, MovementPreview, TreasurySummary, Wallet } from "@/types/treasury";
import { CoinAmountInput } from "./CoinAmountInput";
import { CoinDisplay } from "./CoinDisplay";
import { PreviewList } from "./MovementDialog";

type Props = {
  campaignId: number;
  summary: TreasurySummary;
  /** El monedero del que se roba. */
  wallet: Wallet;
  onClose: () => void;
  onDone: () => void;
};

type PreviewState = { json: string; data: MovementPreview | null; error: string | null };

/**
 * Robo del director. Si el jugador no se da cuenta (o no hay tirada), el movimiento queda oculto
 * para los jugadores: el saldo baja, pero solo el director lo ve en el historial hasta revelarlo.
 * Si se da cuenta, el director decide en el momento: concretar el robo (el jugador lo ve) o
 * frustrarlo (no se registra nada).
 */
export function TheftDialog({ campaignId, summary, wallet, onClose, onDone }: Props) {
  const t = useTranslations("treasury.theft");
  const tc = useTranslations("common");
  const targets = theftTargets(wallet, summary);
  const [coins, setCoins] = useState<CoinsInput>({});
  const [target, setTarget] = useState<string>(targets[0] ? String(targets[0].walletId) : "");
  const [description, setDescription] = useState("");
  const [withRoll, setWithRoll] = useState(false);
  const [dc, setDc] = useState("");
  const [result, setResult] = useState("");
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewTick, setPreviewTick] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef<{ json: string; key: string } | null>(null);

  const request = buildTheftRequest(wallet.id, {
    coins,
    targetWalletId: target ? Number(target) : null,
    description,
    roll: withRoll ? { dc, result } : null,
  });
  const json = request ? JSON.stringify(request) : "";
  const debouncedJson = useDebouncedValue(json, 350);

  useEffect(() => {
    if (!debouncedJson) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    previewMovement(campaignId, JSON.parse(debouncedJson))
      .then((data) => !cancelled && setPreview({ json: debouncedJson, data, error: null }))
      .catch((err) => !cancelled && setPreview({ json: debouncedJson, data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [campaignId, debouncedJson, previewTick]);

  const ready = preview !== null && preview.json === json && preview.data !== null;
  const pending = json !== "" && (preview === null || preview.json !== json);
  const noticed = ready && preview.data?.noticed === true;

  const submit = async () => {
    if (!request || !ready) return;
    if (keyRef.current?.json !== json) keyRef.current = { json, key: newIdempotencyKey() };
    setSaving(true);
    setError(null);
    try {
      await executeMovement(campaignId, request, keyRef.current.key);
      toast.success(noticed ? t("doneVisible") : t("doneHidden"));
      onDone();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, t("saveError")));
      setPreviewTick((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const foil = () => {
    toast.info(t("foiled"));
    onClose();
  };

  const rollError = (text: string) => (text.trim() && rollValue(text) == null ? t("rollRange") : null);
  const dcNum = rollValue(dc);
  const resultNum = rollValue(result);

  return (
    <Modal
      open
      onClose={onClose}
      busy={saving}
      size="lg"
      title={t("title", { wallet: walletLabel(wallet) })}
      description={wallet.balance ? <span className="inline-flex flex-wrap items-baseline gap-2">{t("victimBalance")} <CoinDisplay coins={wallet.balance} size="sm" /></span> : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          {noticed ? (
            <>
              <Button variant="secondary" onClick={foil} disabled={saving}>{t("foil")}</Button>
              <Button variant="danger" onClick={submit} loading={saving} loadingText={t("saving")}>{t("confirmVisible")}</Button>
            </>
          ) : (
            <Button variant="danger" onClick={submit} loading={saving} loadingText={t("saving")} disabled={!ready}>{t("confirmHidden")}</Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Alert tone="info">{t("explanation")}</Alert>
        <CoinAmountInput legend={t("amount")} value={coins} onChange={(c) => { setCoins(c); setError(null); }} autoFocus />
        <Field label={t("target")} hint={t("targetHint")}>
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} value={target} onChange={(e) => setTarget(e.target.value)}>
              {targets.map((o) => <option key={o.walletId} value={o.walletId}>{o.label}</option>)}
              <option value="">{t("nobody")}</option>
            </Select>
          )}
        </Field>
        <Field label={t("description")} hint={t("descriptionHint")}>
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} rows={2} maxLength={255} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("descriptionPlaceholder")} />}
        </Field>

        <fieldset className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-line p-4">
          <legend className="px-1 text-sm font-semibold text-ink">{t("perceptionLegend")}</legend>
          <Checkbox label={t("withRoll")} description={t("withRollHint")} checked={withRoll} onChange={(e) => setWithRoll(e.target.checked)} />
          {withRoll ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("dc")} hint={t("dcHint")} error={rollError(dc)}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" autoComplete="off" value={dc} onChange={(e) => setDc(e.target.value)} className="tabular max-w-32" />}
              </Field>
              <Field label={t("result")} hint={t("resultHint")} error={rollError(result)}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" autoComplete="off" value={result} onChange={(e) => setResult(e.target.value)} className="tabular max-w-32" />}
              </Field>
            </div>
          ) : null}
        </fieldset>

        <div aria-live="polite" className="min-h-16 rounded-[var(--radius-control)] border border-dashed border-line-strong bg-vellum px-4 py-3">
          <p className="mb-2 text-sm font-semibold text-ink">{t("previewTitle")}</p>
          {!json ? (
            <p className="text-sm text-ink-faint">{t("previewEmpty")}</p>
          ) : pending ? (
            <p className="flex items-center gap-2 text-sm text-ink-faint"><Spinner size={14} /> {t("previewLoading")}</p>
          ) : preview?.error ? (
            <p className="text-sm text-blood">{preview.error}</p>
          ) : preview?.data ? (
            <>
              <p className={noticed ? "mb-2 text-sm font-semibold text-blood" : "mb-2 text-sm font-semibold text-moss-700"}>
                {!withRoll || dcNum == null || resultNum == null
                  ? t("noRollOutcome")
                  : noticed
                    ? t("noticed", { result: resultNum, dc: dcNum })
                    : t("notNoticed", { result: resultNum, dc: dcNum })}
              </p>
              <PreviewList preview={preview.data} />
              {noticed ? <p className="mt-2 text-sm text-ink-soft">{t("decide")}</p> : null}
            </>
          ) : null}
        </div>

        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>
    </Modal>
  );
}
