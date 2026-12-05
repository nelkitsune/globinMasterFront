"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { joinCampaignByCode, type Campaign } from "@/api/campaignsApi";
import { getErrorMessage } from "@/lib/errors";
import { Button, Field, Input, Modal } from "@/components/ui";

export function JoinCampaignModal({ open, onClose, onJoined }: { open: boolean; onClose: () => void; onJoined: (c: Campaign) => void }) {
  const t = useTranslations("joinCampaign");
  const tc = useTranslations("common");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setCode("");
      setError(null);
    }
  }, [open]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError(t("codeRequired"));
      return;
    }
    setLoading(true);
    try {
      const campaign = await joinCampaignByCode(code);
      onJoined(campaign);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, t("error")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={loading}
      size="sm"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>{tc("cancel")}</Button>
          <Button type="submit" form="form-unirse" loading={loading} loadingText={t("joining")}>{t("join")}</Button>
        </>
      }
    >
      <form id="form-unirse" onSubmit={onSubmit} noValidate>
        <Field label={t("code")} error={error} required>
          {(p) => (
            <Input
              id={p.id}
              aria-describedby={p.describedBy}
              invalid={p.invalid}
              data-autofocus
              value={code}
              maxLength={16}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError(null);
              }}
              placeholder="GM-XXXXXXXX"
              className="tabular text-lg tracking-wider"
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
