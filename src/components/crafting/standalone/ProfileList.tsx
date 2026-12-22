"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createPersonalProfile, deletePersonalProfile, updatePersonalProfile } from "@/api/craftingStandaloneApi";
import { Alert, Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, LoadingState, toast } from "@/components/ui";
import type { UseAsyncResult } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import type { CrafterProfileData } from "@/types/craftingCampaign";
import type { PersonalProfile } from "@/types/craftingStandalone";
import { ProfileForm } from "../campaign/ProfileForm";

export const MAX_PROFILE_NAME = 100;
const NEW = "new";

/**
 * Perfiles de fabricante propios (Etapa 7), fuera de las campañas: los mismos datos que el perfil de un personaje,
 * con un nombre. Nadie los verifica; los usa el cálculo con sesión y los diseños que los eligen.
 */
export function ProfileList({ profiles }: { profiles: UseAsyncResult<PersonalProfile[]> }) {
  const t = useTranslations("crafting.standalone.profiles");
  const tp = useTranslations("crafting.campaign.profile");
  const [selected, setSelected] = useState<number | typeof NEW | null>(null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (profiles.loading) return <LoadingState />;
  if (profiles.error || !profiles.data) return <ErrorState message={profiles.error ?? ""} onRetry={profiles.reload} />;
  const list = profiles.data;
  const current = typeof selected === "number" ? list.find((p) => p.id === selected) ?? null : null;
  const editing = selected === NEW || current !== null;

  const open = (p: PersonalProfile | null) => {
    setSelected(p ? p.id : NEW);
    setName(p?.name ?? "");
    setNameError(null);
  };

  const save = async (data: CrafterProfileData) => {
    const n = name.trim();
    if (!n) {
      setNameError(t("nameRequired"));
      return;
    }
    setBusy(true);
    try {
      const saved = current
        ? await updatePersonalProfile(current.id, n, data, current.version)
        : await createPersonalProfile(n, data);
      profiles.setData((prev) => {
        const rest = (prev ?? []).filter((p) => p.id !== saved.id);
        return [...rest, saved].sort((a, b) => a.name.localeCompare(b.name));
      });
      setSelected(saved.id);
      toast.success(t("saved"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!current) return;
    setBusy(true);
    try {
      await deletePersonalProfile(current.id);
      profiles.setData((prev) => (prev ?? []).filter((p) => p.id !== current.id));
      setSelected(null);
      setConfirming(false);
      toast.success(t("deleted"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="perfiles-titulo" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="perfiles-titulo" className="font-display text-2xl font-bold">{t("title")}</h2>
        <Button variant="secondary" onClick={() => open(null)} icon="plus">{t("new")}</Button>
      </div>
      <p className="text-sm text-ink-soft">{t("intro")}</p>

      {list.length ? (
        <ul className="flex flex-wrap gap-2" aria-label={t("listLabel")}>
          {list.map((p) => (
            <li key={p.id}>
              <Button size="sm" variant={p.id === selected ? "primary" : "secondary"} aria-pressed={p.id === selected} onClick={() => open(p)}>
                {p.name}
              </Button>
            </li>
          ))}
        </ul>
      ) : selected !== NEW ? (
        <EmptyState icon="user" title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : null}

      {editing ? (
        <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-paper p-4">
          <h3 className="font-display text-lg font-semibold">{current ? current.name : t("newTitle")}</h3>
          <Alert tone="info">{t("help")}</Alert>
          <ProfileForm
            key={current?.id ?? NEW}
            data={current?.data ?? null}
            feats={current?.feats ?? EMPTY}
            spells={current?.spells ?? EMPTY}
            legend={t("legend")}
            canEdit
            busy={busy}
            submitLabel={tp("save")}
            onSubmit={save}
            before={
              <Field label={t("name")} required error={nameError ?? undefined}>
                {(p) => (
                  <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={MAX_PROFILE_NAME} value={name}
                    onChange={(e) => { setName(e.target.value); setNameError(null); }} />
                )}
              </Field>
            }
            extraActions={current ? (
              <Button variant="danger" onClick={() => setConfirming(true)} disabled={busy} icon="trash">{t("delete")}</Button>
            ) : null}
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={confirming}
        title={t("deleteTitle")}
        description={t("deleteDescription", { name: current?.name ?? "" })}
        confirmLabel={t("delete")}
        loading={busy}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}

const EMPTY: never[] = [];
