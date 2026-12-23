"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { INTL_TAG, type AppLocale } from "@/i18n/config";
import { removeMemberFromCampaign, transferCampaignOwnership, type MemberResponse } from "@/api/campaignsApi";
import { getErrorMessage } from "@/lib/errors";
import { Badge, Button, ConfirmDialog, toast } from "@/components/ui";


type Props = {
  campaignId: number;
  members: MemberResponse[];
  isOwner: boolean;
  currentUserId?: number;
  onChanged: () => void;
};

export function MembersPanel({ campaignId, members, isOwner, currentUserId, onChanged }: Props) {
  const t = useTranslations("members");
  const locale = useLocale() as AppLocale;
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(INTL_TAG[locale], { day: "numeric", month: "short", year: "numeric" }), [locale]);
  const [removing, setRemoving] = useState<MemberResponse | null>(null);
  const [transferring, setTransferring] = useState<MemberResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const sorted = [...members].sort((a, b) => (a.role === "OWNER" ? -1 : b.role === "OWNER" ? 1 : a.username.localeCompare(b.username, locale)));

  const run = async (action: () => Promise<void>, success: string, done: () => void) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      done();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
        {sorted.map((m) => (
          <li key={m.userId} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss-100 font-bold text-moss-800">
              {m.username.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-[10rem] flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                <span className="truncate">{m.username}</span>
                {m.userId === currentUserId ? <span className="text-sm font-normal text-ink-faint">{t("you")}</span> : null}
                {m.role === "OWNER" ? <Badge tone="brass">{t("gameMaster")}</Badge> : null}
              </p>
              {m.joinedAt ? <p className="text-sm text-ink-faint">{t("joinedOn", { date: dateFormat.format(new Date(m.joinedAt)) })}</p> : null}
            </div>
            {isOwner && m.role !== "OWNER" ? (
              <div className="ml-auto flex shrink-0 flex-wrap justify-end gap-1">
                <Button size="sm" variant="ghost" icon="crown" aria-label={t("transferTo", { name: m.username })} onClick={() => setTransferring(m)}>
                  {t("transferShort")}
                </Button>
                <Button size="sm" variant="dangerText" icon="minus" aria-label={t("removeFromCampaign", { name: m.username })} onClick={() => setRemoving(m)}>
                  {t("removeShort")}
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={Boolean(removing)}
        title={t("removeTitle", { name: removing?.username ?? "" })}
        description={t("removeDescription")}
        confirmLabel={t("removeConfirm")}
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={() => removing && run(() => removeMemberFromCampaign(campaignId, removing.userId), t("removed", { name: removing.username }), () => setRemoving(null))}
      />
      <ConfirmDialog
        open={Boolean(transferring)}
        title={t("transferTitle", { name: transferring?.username ?? "" })}
        description={t("transferDescription")}
        confirmLabel={t("transferConfirm")}
        tone="primary"
        loading={busy}
        onCancel={() => setTransferring(null)}
        onConfirm={() => transferring && run(() => transferCampaignOwnership(campaignId, transferring.userId), t("transferred", { name: transferring.username }), () => setTransferring(null))}
      />
    </>
  );
}
