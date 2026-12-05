"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { INTL_TAG, type AppLocale } from "@/i18n/config";
import { createXpLog, listXpLogs } from "@/api/campaignXpLogApi";
import { listCampaignCharacters } from "@/api/campaignCharacterApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/cn";
import { Alert, Button, EmptyState, ErrorState, Field, Input, Modal, Pagination, Skeleton, Textarea, toast } from "@/components/ui";


function XpFormModal({ open, onClose, campaignId, onCreated }: { open: boolean; onClose: () => void; campaignId: number; onCreated: () => void }) {
  const t = useTranslations("xp");
  const tc = useTranslations("common");
  const characters = useAsync(() => listCampaignCharacters(campaignId), [campaignId, open], { enabled: open });
  const [xp, setXp] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const players = (characters.data ?? []).filter((c) => !c.isNpc && !c.isDeleted);

  const reset = () => {
    setXp("");
    setDescription("");
    setSelected([]);
    setError(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number.parseInt(xp, 10);
    if (!Number.isFinite(amount) || amount <= 0) return setError(t("errors.amount"));
    if (selected.length === 0) return setError(t("errors.characters"));
    setSaving(true);
    try {
      const names = players.filter((p) => selected.includes(p.characterId)).map((p) => p.characterName);
      await createXpLog(campaignId, { xpGained: amount, description: description.trim() || undefined, participantsText: names.join(", ") });
      toast.success(t("created"));
      reset();
      onCreated();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      title={t("register")}
      description={t("formDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-xp" loading={saving} loadingText={t("registering")}>{t("submit")}</Button>
        </>
      }
    >
      <form id="form-xp" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Field label={t("amount")} required>
          {(p) => <Input id={p.id} type="number" inputMode="numeric" min={1} data-autofocus value={xp} onChange={(e) => setXp(e.target.value)} placeholder={t("amountPlaceholder")} className="max-w-40" />}
        </Field>
        <Field label={t("description")} hint={t("optional")}>
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} rows={3} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("descriptionPlaceholder")} />}
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">{t("participants")}</legend>
          {characters.loading ? (
            <Skeleton className="h-10" />
          ) : players.length === 0 ? (
            <p className="text-sm text-ink-faint">{t("noPlayers")}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {players.map((p) => {
                const on = selected.includes(p.characterId);
                return (
                  <button
                    key={p.characterId}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSelected((s) => (on ? s.filter((x) => x !== p.characterId) : [...s, p.characterId]))}
                    className={cn(
                      "h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors",
                      on ? "border-moss-600 bg-moss-600 text-vellum" : "border-line-strong bg-paper text-ink-soft hover:border-moss-400"
                    )}
                  >
                    {p.characterName}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>
      </form>
    </Modal>
  );
}

export function XpPanel({ campaignId, isOwner }: { campaignId: number; isOwner: boolean }) {
  const t = useTranslations("xp");
  const locale = useLocale() as AppLocale;
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(INTL_TAG[locale], { day: "numeric", month: "long", year: "numeric" }), [locale]);
  const [page, setPage] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const logs = useAsync(() => listXpLogs(campaignId, page), [campaignId, page]);
  const list = logs.data?.content ?? [];

  return (
    <div>
      {isOwner ? (
        <div className="mb-5">
          <Button icon="plus" onClick={() => setFormOpen(true)}>{t("register")}</Button>
        </div>
      ) : null}

      {logs.loading && !logs.data ? (
        <div className="flex flex-col gap-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : logs.error ? (
        <ErrorState message={logs.error} onRetry={logs.reload} />
      ) : list.length === 0 ? (
        <EmptyState icon="scroll" title={t("emptyTitle")} description={isOwner ? t("emptyOwner") : undefined} />
      ) : (
        <>
          <ol className="relative flex flex-col gap-3 border-l-2 border-line pl-5">
            {list.map((log) => (
              <li key={log.id} className="relative">
                <span className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-paper bg-moss-600" aria-hidden="true" />
                <article className="rounded-[var(--radius-card)] border border-line bg-paper p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="tabular font-display text-2xl font-bold text-moss-700">{t("gained", { xp: log.xpGained })}</p>
                    <time className="text-sm text-ink-faint" dateTime={log.createdAt}>{dateFormat.format(new Date(log.createdAt))}</time>
                  </div>
                  {log.description ? <p className="mt-1 text-ink-soft">{log.description}</p> : null}
                  {log.participants?.length ? (
                    <p className="mt-2 text-sm text-ink-faint">{log.participants.map((p) => p.displayName).join(", ")}</p>
                  ) : null}
                </article>
              </li>
            ))}
          </ol>
          <Pagination className="mt-6" page={page} totalPages={logs.data?.totalPages ?? 0} onChange={setPage} disabled={logs.loading} />
        </>
      )}

      {isOwner ? <XpFormModal open={formOpen} onClose={() => setFormOpen(false)} campaignId={campaignId} onCreated={() => (page === 0 ? logs.reload() : setPage(0))} /> : null}
    </div>
  );
}
