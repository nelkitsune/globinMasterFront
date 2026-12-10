"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { correctMovement, newIdempotencyKey } from "@/api/treasuryApi";
import { Alert, Button, Field, Modal, Textarea, toast } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";
import type { Movement } from "@/types/treasury";
import { CoinDisplay } from "./CoinDisplay";

/**
 * Corrección de un movimiento (solo el director). No se edita ni se borra nada: se registra un
 * movimiento nuevo que devuelve el dinero, y los dos quedan en el historial.
 */
export function CorrectionDialog({ campaignId, movement, onClose, onDone }: { campaignId: number; movement: Movement; onClose: () => void; onDone: () => void }) {
  const t = useTranslations("treasury.correction");
  const tc = useTranslations("common");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef<{ reason: string; key: string } | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = reason.trim();
    if (keyRef.current?.reason !== text) keyRef.current = { reason: text, key: newIdempotencyKey() };
    setSaving(true);
    setError(null);
    try {
      await correctMovement(campaignId, movement.id, text, keyRef.current.key);
      toast.success(t("done"));
      onDone();
      onClose();
    } catch (err) {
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
      title={t("title", { id: movement.id })}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-correction" variant="danger" loading={saving} loadingText={tc("saving")}>{t("confirm")}</Button>
        </>
      }
    >
      <form id="form-correction" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <p className="flex flex-wrap items-baseline gap-2 text-sm text-ink-soft">
          {t("amount")} <CoinDisplay coins={movement.requested} size="sm" />
        </p>
        <Field label={t("reason")} hint={t("optional")}>
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} rows={2} maxLength={255} data-autofocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("reasonPlaceholder")} />}
        </Field>
        {error ? <Alert tone="error">{error}</Alert> : null}
      </form>
    </Modal>
  );
}
