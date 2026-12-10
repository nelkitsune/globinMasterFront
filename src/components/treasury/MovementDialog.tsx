"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { executeMovement, newIdempotencyKey, previewMovement } from "@/api/treasuryApi";
import { Alert, Button, Field, Input, Modal, Select, Spinner, Textarea, toast } from "@/components/ui";
import { useDebouncedValue } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { coinValue, DENOMINATIONS, walletLabel } from "@/lib/treasury/coins";
import {
  availableModes,
  buildRequest,
  transferSources,
  transferTargets,
  type OperationForm,
  type OperationMode,
} from "@/lib/treasury/operations";
import type { Denomination, MovementPreview, TreasurySummary, Wallet, WalletKind } from "@/types/treasury";
import { CoinAmountInput } from "./CoinAmountInput";
import { CoinDisplay } from "./CoinDisplay";

type Props = {
  campaignId: number;
  summary: TreasurySummary;
  wallet: Wallet;
  initialMode: OperationMode;
  onClose: () => void;
  /** Después de registrar la operación (para recargar saldos e historial). */
  onDone: () => void;
  /** Si el director elige "Robar": el robo tiene su propio diálogo. */
  onTheft?: () => void;
};

type PreviewState = { json: string; data: MovementPreview | null; error: string | null };

/** Etiqueta de cada operación: en un fondo, las transferencias son "aportar" y "sacar". */
export function useModeLabel(kind: WalletKind) {
  const t = useTranslations("treasury.modes");
  return (mode: OperationMode) => {
    if (kind === "ENTITY" && mode === "TRANSFER_IN") return t("contribute");
    if (kind === "ENTITY" && mode === "TRANSFER_OUT") return t("takeOut");
    return t(mode);
  };
}

export function MovementDialog({ campaignId, summary, wallet, initialMode, onClose, onDone, onTheft }: Props) {
  const t = useTranslations("treasury.dialog");
  const tc = useTranslations("common");
  const tCoins = useTranslations("treasury.coins");
  const modeLabel = useModeLabel(wallet.kind);
  const allModes = useMemo(() => availableModes(wallet, summary), [wallet, summary]);
  const modes = useMemo<OperationMode[]>(() => allModes.filter((m) => m !== "THEFT"), [allModes]);

  const [form, setForm] = useState<OperationForm>({
    mode: modes.includes(initialMode) ? initialMode : (modes[0] ?? "DEPOSIT"),
    coins: {},
    otherWalletId: null,
    exchangeFrom: "PO",
    exchangeTo: "PC",
    exchangeAmount: "",
    description: "",
  });
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewTick, setPreviewTick] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Una clave por pedido: un reintento del mismo pedido no se registra dos veces. */
  const keyRef = useRef<{ json: string; key: string } | null>(null);

  const others = form.mode === "TRANSFER_OUT" ? transferTargets(wallet, summary) : form.mode === "TRANSFER_IN" ? transferSources(wallet, summary) : [];
  const otherWalletId = others.some((o) => o.walletId === form.otherWalletId) ? form.otherWalletId : (others[0]?.walletId ?? null);
  const request = buildRequest(wallet.id, { ...form, otherWalletId });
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

  const update = (patch: Partial<OperationForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setError(null);
  };

  const previewReady = preview !== null && preview.json === json && preview.data !== null;
  const previewPending = json !== "" && (preview === null || preview.json !== json);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!request || !previewReady) return;
    if (keyRef.current?.json !== json) keyRef.current = { json, key: newIdempotencyKey() };
    setSaving(true);
    setError(null);
    try {
      const { replayed } = await executeMovement(campaignId, request, keyRef.current.key);
      toast.success(replayed ? t("replayed") : t("done"));
      onDone();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, t("saveError")));
      // El saldo pudo cambiar mientras tanto: la vista previa se vuelve a calcular.
      setPreviewTick((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const balance = wallet.balance;
  const fromCount = balance ? coinValue(balance, form.exchangeFrom) : 0;
  const isTransfer = form.mode === "TRANSFER_OUT" || form.mode === "TRANSFER_IN";

  return (
    <Modal
      open
      onClose={onClose}
      busy={saving}
      size="lg"
      title={t("title", { wallet: walletLabel(wallet) })}
      description={balance ? <span className="inline-flex flex-wrap items-baseline gap-2">{t("currentBalance")} <CoinDisplay coins={balance} size="sm" /></span> : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-movement" loading={saving} loadingText={t("saving")} disabled={!previewReady}>
            {t("confirm")}
          </Button>
        </>
      }
    >
      <form id="form-movement" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label={t("operation")}>
          {(p) => (
            <Select
              id={p.id}
              value={form.mode}
              onChange={(e) => (e.target.value === "THEFT" ? onTheft?.() : update({ mode: e.target.value as OperationMode }))}
            >
              {modes.map((m) => (
                <option key={m} value={m}>{modeLabel(m)}</option>
              ))}
              {onTheft && allModes.includes("THEFT") ? <option value="THEFT">{modeLabel("THEFT")}</option> : null}
            </Select>
          )}
        </Field>

        {isTransfer ? (
          <Field label={form.mode === "TRANSFER_OUT" ? t("target") : t("source")}>
            {(p) => (
              <Select id={p.id} value={otherWalletId ?? ""} onChange={(e) => update({ otherWalletId: Number(e.target.value) })}>
                {others.map((o) => (
                  <option key={o.walletId} value={o.walletId}>{o.label}</option>
                ))}
              </Select>
            )}
          </Field>
        ) : null}

        {form.mode === "EXCHANGE" ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t("exchangeFrom")}>
              {(p) => (
                <Select id={p.id} value={form.exchangeFrom} onChange={(e) => update({ exchangeFrom: e.target.value as Denomination })}>
                  {DENOMINATIONS.map((d) => <option key={d} value={d}>{tCoins(`name.${d}`)}</option>)}
                </Select>
              )}
            </Field>
            <Field label={t("exchangeTo")} error={form.exchangeFrom === form.exchangeTo ? t("sameCoin") : null}>
              {(p) => (
                <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.exchangeTo} onChange={(e) => update({ exchangeTo: e.target.value as Denomination })}>
                  {DENOMINATIONS.map((d) => <option key={d} value={d}>{tCoins(`name.${d}`)}</option>)}
                </Select>
              )}
            </Field>
            <Field label={t("exchangeAmount")} hint={t("exchangeAmountHint", { count: fromCount, coin: tCoins(`short.${form.exchangeFrom}`) })}>
              {(p) => (
                <Input
                  id={p.id}
                  aria-describedby={p.describedBy}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={t("exchangeAll")}
                  value={form.exchangeAmount}
                  onChange={(e) => update({ exchangeAmount: e.target.value })}
                  className="tabular text-right"
                />
              )}
            </Field>
          </div>
        ) : (
          <CoinAmountInput legend={t("amount")} value={form.coins} onChange={(coins) => update({ coins })} autoFocus />
        )}

        <Field label={t("description")} hint={t("optional")}>
          {(p) => (
            <Textarea id={p.id} aria-describedby={p.describedBy} rows={2} maxLength={255} value={form.description} onChange={(e) => update({ description: e.target.value })} placeholder={t("descriptionPlaceholder")} />
          )}
        </Field>

        <div aria-live="polite" className="min-h-16 rounded-[var(--radius-control)] border border-dashed border-line-strong bg-vellum px-4 py-3">
          <p className="mb-2 text-sm font-semibold text-ink">{t("previewTitle")}</p>
          {!json ? (
            <p className="text-sm text-ink-faint">{t("previewEmpty")}</p>
          ) : previewPending ? (
            <p className="flex items-center gap-2 text-sm text-ink-faint"><Spinner size={14} /> {t("previewLoading")}</p>
          ) : preview?.error ? (
            <p className="text-sm text-blood">{preview.error}</p>
          ) : preview?.data ? (
            <PreviewList preview={preview.data} />
          ) : null}
        </div>

        {error ? <Alert tone="error">{error}</Alert> : null}
      </form>
    </Modal>
  );
}

export function PreviewList({ preview }: { preview: MovementPreview }) {
  const t = useTranslations("treasury.dialog");
  return (
    <ul className="flex flex-col gap-2.5">
      {preview.received ? (
        <li className="text-sm text-ink-soft">
          {t("youGive")} <CoinDisplay coins={preview.requested} size="sm" /> · {t("youReceive")} <CoinDisplay coins={preview.received} size="sm" />
        </li>
      ) : null}
      {preview.wallets.map((w) => (
        <li key={w.walletId} className="text-sm">
          <p className="font-semibold text-ink">{w.label ?? "—"}</p>
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <CoinDisplay coins={w.delta} signed size="sm" />
            <span className="text-ink-faint" aria-hidden="true">→</span>
            <span className="sr-only">{t("resultingBalance")}</span>
            <CoinDisplay coins={w.after} size="sm" />
          </p>
        </li>
      ))}
    </ul>
  );
}
