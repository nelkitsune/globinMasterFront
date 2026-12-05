"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  addCampaignHomebrewFeat,
  addCampaignHomebrewRule,
  addCampaignHomebrewSpell,
  getCampaignHomebrew,
  removeCampaignHomebrewFeat,
  removeCampaignHomebrewRule,
  removeCampaignHomebrewSpell,
} from "@/api/campaignHomebrewApi";
import { listMyHomebrewFeats } from "@/api/featsApi";
import { listMyHomebrewSpells } from "@/api/spellsApi";
import { listMyRules } from "@/api/rulesApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { Button, EmptyState, ErrorState, IconButton, Modal, Skeleton, toast } from "@/components/ui";

type Kind = "rules" | "feats" | "spells";
type Item = { id: number; name: string };

const KINDS: Record<Kind, { title: string; singular: string; href: (id: number) => string }> = {
  rules: { title: "Reglas caseras", singular: "regla", href: (id) => `/reglas/${id}` },
  feats: { title: "Dotes caseras", singular: "dote", href: (id) => `/dotes/${id}` },
  spells: { title: "Conjuros caseros", singular: "conjuro", href: (id) => `/conjuros/${id}` },
};

const actions = {
  rules: { add: addCampaignHomebrewRule, remove: removeCampaignHomebrewRule, mine: listMyRules },
  feats: { add: addCampaignHomebrewFeat, remove: removeCampaignHomebrewFeat, mine: listMyHomebrewFeats },
  spells: { add: addCampaignHomebrewSpell, remove: removeCampaignHomebrewSpell, mine: listMyHomebrewSpells },
};

const toItems = (list: Array<{ id?: number; name: string }> | undefined): Item[] =>
  (list ?? []).filter((x): x is Item => typeof x.id === "number").sort((a, b) => a.name.localeCompare(b.name, "es"));

function AddModal({ kind, enabledIds, campaignId, onClose, onChanged }: { kind: Kind | null; enabledIds: Set<number>; campaignId: number; onClose: () => void; onChanged: () => void }) {
  const mine = useAsync(async () => (kind ? toItems(await actions[kind].mine()) : []), [kind], { enabled: Boolean(kind) });
  const [busyId, setBusyId] = useState<number | null>(null);
  const available = (mine.data ?? []).filter((i) => !enabledIds.has(i.id));

  const add = async (item: Item) => {
    if (!kind) return;
    setBusyId(item.id);
    try {
      await actions[kind].add(campaignId, item.id);
      toast.success(`${item.name} quedó habilitado en la campaña.`);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open={Boolean(kind)} onClose={onClose} title={kind ? `Habilitar ${KINDS[kind].title.toLowerCase()}` : ""} description="Elegí qué contenido tuyo pueden consultar los jugadores de esta campaña.">
      {mine.loading ? (
        <Skeleton className="h-24" />
      ) : mine.error ? (
        <ErrorState message={mine.error} onRetry={mine.reload} />
      ) : available.length === 0 ? (
        <EmptyState
          icon="scroll"
          title={(mine.data ?? []).length === 0 ? "Todavía no creaste contenido de este tipo" : "Ya habilitaste todo tu contenido de este tipo"}
          action={<Link href="/reglas-caseras" className="font-semibold text-moss-700 hover:underline">Ir a contenido casero</Link>}
        />
      ) : (
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {available.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="font-semibold">{item.name}</span>
              <Button size="sm" variant="subtle" icon="plus" loading={busyId === item.id} onClick={() => add(item)}>Habilitar</Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export function HomebrewPanel({ campaignId, isOwner }: { campaignId: number; isOwner: boolean }) {
  const homebrew = useAsync(() => getCampaignHomebrew(campaignId), [campaignId]);
  const [adding, setAdding] = useState<Kind | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const groups = useMemo(
    () => ({ rules: toItems(homebrew.data?.rules), feats: toItems(homebrew.data?.feats), spells: toItems(homebrew.data?.spells) }),
    [homebrew.data]
  );

  const remove = async (kind: Kind, item: Item) => {
    setBusy(`${kind}-${item.id}`);
    try {
      await actions[kind].remove(campaignId, item.id);
      toast.success(`${item.name} ya no está habilitado en la campaña.`);
      homebrew.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  if (homebrew.loading) return <div className="grid gap-4 md:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-40" />)}</div>;
  if (homebrew.error) return <ErrorState message={homebrew.error} onRetry={homebrew.reload} />;

  return (
    <div>
      <p className="mb-5 max-w-2xl text-ink-soft">
        Reglas, dotes y conjuros caseros que se usan en esta campaña. {isOwner ? "Solo vos podés habilitarlos o quitarlos." : "Los habilita el director de juego."}
      </p>
      <div className="grid gap-4 lg:grid-cols-3">
        {(Object.keys(KINDS) as Kind[]).map((kind) => (
          <section key={kind} className="flex flex-col rounded-[var(--radius-card)] border border-line bg-paper">
            <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h3 className="text-lg font-semibold">
                {KINDS[kind].title} <span className="tabular text-base font-normal text-ink-faint">{groups[kind].length}</span>
              </h3>
              {isOwner ? <IconButton icon="plus" size="sm" label={`Habilitar ${KINDS[kind].singular}`} onClick={() => setAdding(kind)} /> : null}
            </header>
            {groups[kind].length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-ink-faint">Ninguno habilitado.</p>
            ) : (
              <ul className="divide-y divide-line">
                {groups[kind].map((item) => (
                  <li key={item.id} className="flex items-center gap-2 px-4 py-2">
                    <Link href={KINDS[kind].href(item.id)} className="min-w-0 flex-1 truncate font-semibold hover:text-moss-700">{item.name}</Link>
                    {isOwner ? (
                      <IconButton icon="x" size="sm" label={`Quitar ${item.name} de la campaña`} disabled={busy === `${kind}-${item.id}`} onClick={() => remove(kind, item)} />
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {isOwner ? (
        <AddModal
          kind={adding}
          campaignId={campaignId}
          enabledIds={new Set(adding ? groups[adding].map((i) => i.id) : [])}
          onClose={() => setAdding(null)}
          onChanged={homebrew.reload}
        />
      ) : null}
    </div>
  );
}
