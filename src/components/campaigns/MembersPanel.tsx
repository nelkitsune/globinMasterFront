"use client";

import { useState } from "react";
import { removeMemberFromCampaign, transferCampaignOwnership, type MemberResponse } from "@/api/campaignsApi";
import { getErrorMessage } from "@/lib/errors";
import { Badge, ConfirmDialog, IconButton, toast } from "@/components/ui";

const dateFormat = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" });

type Props = {
  campaignId: number;
  members: MemberResponse[];
  isOwner: boolean;
  currentUserId?: number;
  onChanged: () => void;
};

export function MembersPanel({ campaignId, members, isOwner, currentUserId, onChanged }: Props) {
  const [removing, setRemoving] = useState<MemberResponse | null>(null);
  const [transferring, setTransferring] = useState<MemberResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const sorted = [...members].sort((a, b) => (a.role === "OWNER" ? -1 : b.role === "OWNER" ? 1 : a.username.localeCompare(b.username, "es")));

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
          <li key={m.userId} className="flex items-center gap-3 px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss-100 font-bold text-moss-800">
              {m.username.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                <span className="truncate">{m.username}</span>
                {m.userId === currentUserId ? <span className="text-sm font-normal text-ink-faint">(vos)</span> : null}
                {m.role === "OWNER" ? <Badge tone="brass">Director de juego</Badge> : null}
              </p>
              {m.joinedAt ? <p className="text-sm text-ink-faint">Se unió el {dateFormat.format(new Date(m.joinedAt))}</p> : null}
            </div>
            {isOwner && m.role !== "OWNER" ? (
              <div className="flex shrink-0 gap-0.5">
                <IconButton icon="crown" size="sm" label={`Ceder la dirección a ${m.username}`} onClick={() => setTransferring(m)} />
                <IconButton icon="trash" size="sm" variant="danger" label={`Quitar a ${m.username} de la campaña`} onClick={() => setRemoving(m)} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={Boolean(removing)}
        title={`¿Quitar a ${removing?.username}?`}
        description="Deja de ver la campaña. Puede volver a unirse con el código de invitación."
        confirmLabel="Quitar jugador"
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={() => removing && run(() => removeMemberFromCampaign(campaignId, removing.userId), `${removing.username} ya no participa de la campaña.`, () => setRemoving(null))}
      />
      <ConfirmDialog
        open={Boolean(transferring)}
        title={`¿Ceder la dirección a ${transferring?.username}?`}
        description="Pasa a ser el director de juego y vos quedás como jugador. No podés deshacerlo sin que te la devuelva."
        confirmLabel="Ceder la dirección"
        tone="primary"
        loading={busy}
        onCancel={() => setTransferring(null)}
        onConfirm={() => transferring && run(() => transferCampaignOwnership(campaignId, transferring.userId), `${transferring.username} ahora dirige la campaña.`, () => setTransferring(null))}
      />
    </>
  );
}
