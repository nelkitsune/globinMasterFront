"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { listCampaignCharacters, removeCharacterFromCampaign } from "@/api/campaignCharacterApi";
import { listCharacters } from "@/api/characterApi";
import type { MemberResponse } from "@/api/campaignsApi";
import type { CharacterResponse } from "@/types/characters";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { getCampaignCombat } from "@/lib/iniciativa/campaignCombat";
import type { Combatiente } from "@/store/useIniciativaStore";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Skeleton, toast } from "@/components/ui";
import { CharacterFormModal } from "./CharacterFormModal";
import { EncounterModal } from "./EncounterModal";
import { ROUTES } from "@/lib/routes";
import { CharacterAvatar, characterSummary } from "@/components/characters/CharacterAvatar";

type Props = {
  campaignId: number;
  /** Director de una campaña activa: crea, edita y quita personajes. */
  isOwner: boolean;
  /** Campaña activa: los jugadores pueden crear su propio PJ. */
  active: boolean;
  userId?: number | null;
  members: MemberResponse[];
};

export function CharactersPanel({ campaignId, isOwner, active: campaignActive, userId, members }: Props) {
  const t = useTranslations("characters");
  const router = useRouter();
  const te = useTranslations("encounter");
  const links = useAsync(() => listCampaignCharacters(campaignId), [campaignId]);
  // Datos completos (PG, iniciativa, jugador) de los personajes que el usuario puede gestionar.
  const mine = useAsync(listCharacters, [campaignId]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CharacterResponse | null>(null);
  const [encounterOpen, setEncounterOpen] = useState(false);
  const [removing, setRemoving] = useState<{ id: number; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // Combate armado que espera confirmación porque la campaña ya tiene uno a medias.
  const [pendingCombat, setPendingCombat] = useState<{ list: Combatiente[]; current: number } | null>(null);

  /** Carga el combate en la campaña (se guarda en el backend) y abre el gestor. */
  const startCombat = (list: Combatiente[]) => {
    getCampaignCombat(campaignId).store.getState().setLista(list);
    setPendingCombat(null);
    router.push(ROUTES.tools.page("initiative", campaignId));
  };

  const prepareCombat = async (list: Combatiente[]) => {
    setEncounterOpen(false);
    const combat = getCampaignCombat(campaignId);
    await combat.load();
    const current = combat.store.getState().lista.length;
    if (current > 0) setPendingCombat({ list, current });
    else startCombat(list);
  };

  const details = useMemo(() => Object.fromEntries((mine.data ?? []).map((c) => [c.id, c])), [mine.data]);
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
              <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <CharacterAvatar name={l.characterName} imageUrl={l.imageUrl} />
                <div className="min-w-[10rem] flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={ROUTES.campaignCharacter(campaignId, l.characterId)} className="truncate font-display text-lg font-bold text-ink underline-offset-2 hover:text-moss-800 hover:underline">
                      {l.characterName}
                    </Link>
                    {isOwner && l.isNpc && !l.visibleToPlayers ? <Badge>{t("hidden")}</Badge> : null}
                    {l.userId != null && l.userId === userId ? <Badge tone="moss">{t("yours")}</Badge> : null}
                  </p>
                  <p className="text-sm text-ink-faint">
                    {[l.isNpc ? t("npc") : l.playerUsername ? t("player", { name: l.playerUsername }) : t("pc"),
                      characterSummary(l, (n) => t("level", { level: n }))].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {d ? (
                  <dl className="tabular hidden gap-5 text-sm sm:flex">
                    <div className="text-center"><dt className="text-ink-faint">{t("hpAbbr")}</dt><dd className="font-semibold">{d.maxHp}</dd></div>
                    <div className="text-center"><dt className="text-ink-faint">{t("initAbbr")}</dt><dd className="font-semibold">{d.baseInitiative >= 0 ? `+${d.baseInitiative}` : d.baseInitiative}</dd></div>
                  </dl>
                ) : null}
                {isOwner ? (
                  <div className="ml-auto flex shrink-0 gap-0.5">
                    {d ? <IconButton icon="edit" size="sm" label={t("edit", { name: l.characterName })} onClick={() => { setEditing(d); setFormOpen(true); }} /> : null}
                    <Button size="sm" variant="dangerText" icon="minus" aria-label={t("removeFromCampaign", { name: l.characterName })} onClick={() => setRemoving({ id: l.characterId, name: l.characterName })}>
                      {t("removeShort")}
                    </Button>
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
      ) : campaignActive ? (
        <div className="mb-5">
          <Button icon="plus" onClick={() => { setEditing(null); setFormOpen(true); }}>{t("newOwn")}</Button>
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
          {!isOwner ? <p className="text-sm text-ink-faint">{t("playerNote")}</p> : null}
        </div>
      )}

      <CharacterFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        campaignId={campaignId}
        members={members}
        character={editing}
        canAssign={isOwner}
        selfUserId={userId}
        onSaved={() => { toast.success(editing ? t("updated") : t("created")); reload(); }}
      />
      <EncounterModal
        open={encounterOpen}
        onClose={() => setEncounterOpen(false)}
        items={active}
        details={details}
        onConfirm={(participantes) => void prepareCombat(participantes)}
      />
      <ConfirmDialog
        open={pendingCombat !== null}
        title={te("replaceTitle")}
        description={te("replaceDescription", { count: pendingCombat?.current ?? 0 })}
        confirmLabel={te("replace")}
        tone="danger"
        onCancel={() => setPendingCombat(null)}
        onConfirm={() => pendingCombat && startCombat(pendingCombat.list)}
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
