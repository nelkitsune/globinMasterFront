"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { deleteMyAccount } from "@/api/profileApi";
import { getErrorMessage } from "@/lib/errors";
import { useAuthStore } from "@/store/useAuthStore";
import { Button, Card, Field, Icon, Input, Modal, toast } from "@/components/ui";

/**
 * Zona de peligro del perfil: baja de la cuenta, confirmada con la contraseña.
 * El backend cierra la sesión y borra las cookies; acá solo se limpia el estado local.
 */
export function DeleteAccountCard() {
  const t = useTranslations("profile.delete");
  const tc = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setPassword("");
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError(t("passwordRequired"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteMyAccount(password);
      await useAuthStore.getState().logout();
      toast.success(t("done"));
      router.replace("/");
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col gap-3 border-blood/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-blood/10 text-blood">
          <Icon name="alert" size={20} />
        </span>
        <div>
          <h2 className="text-xl font-semibold">{t("title")}</h2>
          <p className="text-ink-soft">{t("text")}</p>
        </div>
      </div>
      <Button variant="danger" className="shrink-0" onClick={() => setOpen(true)}>
        {t("button")}
      </Button>

      <Modal
        open={open}
        onClose={close}
        title={t("confirmTitle")}
        busy={busy}
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>{tc("cancel")}</Button>
            <Button variant="danger" type="submit" form="delete-account-form" loading={busy}>
              {t("confirm")}
            </Button>
          </>
        }
      >
        <form id="delete-account-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <ul className="list-disc space-y-1 pl-5 text-ink-soft">
            <li>{t("effectCampaigns")}</li>
            <li>{t("effectHomebrew")}</li>
            <li>{t("effectCharacters")}</li>
            <li>{t("effectData")}</li>
          </ul>
          <Field label={t("password")} error={error} required>
            {(p) => (
              <Input
                id={p.id}
                aria-describedby={p.describedBy}
                invalid={p.invalid}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
        </form>
      </Modal>
    </Card>
  );
}
