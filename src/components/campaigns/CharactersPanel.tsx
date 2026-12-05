"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { listCampaignCharacters, removeCharacterFromCampaign } from "@/api/campaignCharacterApi";
import { listCharacters } from "@/api/characterApi";
import type { MemberResponse } from "@/api/campaignsApi";
import type { CharacterResponse } from "@/types/characters";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { useIniciativaStore } from "@/store/useIniciativaStore";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Skeleton, toast } from "@/components/ui";
import { CharacterFormModal } from "./CharacterFormModal";
import { EncounterModal } from "./EncounterModal";

type Props = { campaignId: number; isOwner: boolean; members: MemberResponse[] };

export function CharactersPanel({ campaignId, isOwner, members }: Props) {
  const t = useTranslations("characters");
  const router = useRouter();
  const setLista = useIniciativaStore((s) => s.setLista);
  const links = useAsync(() => listCampaignCharacters(campaignId), [campaignId]);
  // Datos completos (PG, iniciativa, jugador) de los personajes que el usuario puede gestionar.
  const mine = useAsync(listCharacters, [campaignId]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CharacterResponse | null>(null);
  const [encounterOpen, setEncounterOpen] = useState(false);
  const [removing, setRemoving] = useState<{ id: number; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const details = useMemo(() => Object.fromEntries((mine.data ?? []).map((c) => [c.id, c])), [mine.data]);
  const usernames = useMemo(() => Object.fromEntries(members.map((m) => [m.userId, m.username])), [members]);
  const active = (links.data ?? []).filter((l) => !l.isDeleted);
  const pcs = active.filter((l) => !l.isNpc);
  const npcs = active.filter((l) => l.isNpc);

  const reload = () => {
    links.reload();
    mine.reload();
  };

  const confirmRemove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await removeCharacterFromCampaign(campaignId, removing.id);
      toast.success(t("removed", { name: removing.name }));
      setRemoving(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, t("removeError")));
    } finally {
      setBusy(false);
    }
  };

  const renderGroup = (title: string, list: typeof active) =>
    list.length === 0 ? null : (
      <section>
        <h2 className="mb-2 text-lg font-semibold">{title}</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
          {list.map((l) => {
            const d = details[l.characterId];
            return (
              <li key={l.id} className="flex items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-bold">{l.characterName}</p>
                  <p className="text-sm text-ink-faint">
                    {l.isNpc ? t("npc") : d?.userId ? t("player", { name: usernames[d.userId] ?? "—" }) : t("pc")}
                  </p>
                </div>
                {d ? (
                  <dl className="tabular hidden gap-5 text-sm sm:flex">
                    <div className="text-center"><dt className="text-ink-faint">{t("hpAbbr")}</dt><dd className="font-semibold">{d.maxHp}</dd></div>
                    <div className="text-center"><dt className="text-ink-faint">{t("initAbbr")}</dt><dd className="font-semibold">{d.baseInitiative >= 0 ? `+${d.baseInitiative}` : d.baseInitiative}</dd></div>
                  </dl>
                ) : null}
                {isOwner ? (
                  <div className="flex shrink-0 gap-0.5">
                    {d ? <IconButton icon="edit" size="sm" label={t("edit", { name: l.characterName })} onClick={() => { setEditing(d); setFormOpen(true); }} /> : null}
                    <IconButton icon="trash" size="sm" variant="danger" label={t("removeFromCampaign", { name: l.characterName })} onClick={() => setRemoving({ id: l.characterId, name: l.characterName })} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <div>
      {isOwner ? (
        <div className="mb-5 flex flex-wrap gap-2">
          <Button icon="plus" onClick={() => { setEditing(null); setFormOpen(true); }}>{t("new")}</Button>
          <Button variant="secondary" icon="swords" disabled={active.length === 0} onClick={() => setEncounterOpen(true)}>
            {t("prepareCombat")}
          </Button>
        </div>
      ) : null}

      {links.loading ? (
        <div className="flex flex-col gap-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : links.error ? (
        <ErrorState message={links.error} onRetry={reload} />
      ) : active.length === 0 ? (
        <EmptyState
          icon="users"
          title={t("emptyTitle")}
          description={isOwner ? t("emptyOwner") : t("emptyPlayer")}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {renderGroup(t("pcs"), pcs)}
          {renderGroup(t("npcs"), npcs)}
          {!isOwner ? <p className="text-sm text-ink-faint"><Badge>{t("readOnly")}</Badge> {t("readOnlyNote")}</p> : null}
        </div>
      )}

      <CharacterFormModal open={formOpen} onClose={() => setFormOpen(false)} campaignId={campaignId} members={members} character={editing} onSaved={() => { toast.success(editing ? t("updated") : t("created")); reload(); }} />
      <EncounterModal
        open={encounterOpen}
        onClose={() => setEncounterOpen(false)}
        items={active}
        details={details}
        onConfirm={(participantes) => {
          setLista(participantes);
          setEncounterOpen(false);
          router.push("/iniciativa");
        }}
      />
      <ConfirmDialog
        open={Boolean(removing)}
        title={t("removeTitle", { name: removing?.name ?? "" })}
        description={t("removeDescription")}
        confirmLabel={t("removeConfirm")}
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
