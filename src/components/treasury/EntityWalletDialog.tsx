"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { createEntityWallet, updateEntityWallet } from "@/api/treasuryApi";
import { Alert, Button, Checkbox, Field, Input, Modal, Select, Textarea, toast } from "@/components/ui";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import type { Wallet, WalletVisibility } from "@/types/treasury";

type Props = {
  campaignId: number;
  /** null: crear un fondo nuevo. */
  wallet: Wallet | null;
  onClose: () => void;
  onSaved: (wallet: Wallet) => void;
};

/** Crear o editar un fondo compartido (solo el director). */
export function EntityWalletDialog({ campaignId, wallet, onClose, onSaved }: Props) {
  const t = useTranslations("treasury.entity");
  const tc = useTranslations("common");
  const [name, setName] = useState(wallet?.name ?? "");
  const [description, setDescription] = useState(wallet?.description ?? "");
  const [visibility, setVisibility] = useState<WalletVisibility>(wallet?.visibility ?? "PARTY");
  const [canDeposit, setCanDeposit] = useState(wallet?.playersCanDeposit ?? true);
  const [canWithdraw, setCanWithdraw] = useState(wallet?.playersCanWithdraw ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErrors({ name: t("nameRequired") });
    setSaving(true);
    setErrors({});
    setError(null);
    const body = {
      name: name.trim(),
      description: description.trim() || undefined,
      visibility,
      playersCanDeposit: canDeposit,
      playersCanWithdraw: canWithdraw,
    };
    try {
      const saved = wallet ? await updateEntityWallet(campaignId, wallet.id, body) : await createEntityWallet(campaignId, body);
      toast.success(wallet ? t("updated") : t("created"));
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={saving}
      title={wallet ? t("editTitle") : t("createTitle")}
      description={t("formDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-entity-wallet" loading={saving} loadingText={tc("saving")}>
            {wallet ? tc("saveChanges") : t("create")}
          </Button>
        </>
      }
    >
      <form id="form-entity-wallet" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Field label={t("name")} required error={errors.name}>
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} />
          )}
        </Field>
        <Field label={t("description")} hint={t("optional")} error={errors.description}>
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />}
        </Field>
        <Field label={t("visibility")} hint={visibility === "PARTY" ? t("visibilityPartyHint") : t("visibilityPrivateHint")}>
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} value={visibility} onChange={(e) => setVisibility(e.target.value as WalletVisibility)}>
              <option value="PARTY">{t("visibilityParty")}</option>
              <option value="PRIVATE">{t("visibilityPrivate")}</option>
            </Select>
          )}
        </Field>
        <Checkbox label={t("playersCanDeposit")} description={t("playersCanDepositHint")} checked={canDeposit} onChange={(e) => setCanDeposit(e.target.checked)} disabled={visibility === "PRIVATE"} />
        <Checkbox label={t("playersCanWithdraw")} description={t("playersCanWithdrawHint")} checked={canWithdraw} onChange={(e) => setCanWithdraw(e.target.checked)} disabled={visibility === "PRIVATE"} />
        {visibility === "PRIVATE" ? <p className="text-sm text-ink-faint">{t("privateNoPlayers")}</p> : null}
      </form>
    </Modal>
  );
}
