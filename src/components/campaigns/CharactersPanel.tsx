"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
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
      toast.success(`${removing.name} ya no forma parte de la campaña.`);
      setRemoving(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo quitar el personaje."));
    } finally {
      setBusy(false);
    }
  };

  const renderGroup = (title: string, list: typeof active) =>
    list.length === 0 ? null : (
      <section>
        <h3 className="mb-2 text-lg font-semibold">{title}</h3>
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
          {list.map((l) => {
            const d = details[l.characterId];
            return (
              <li key={l.id} className="flex items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-bold">{l.characterName}</p>
                  <p className="text-sm text-ink-faint">
                    {l.isNpc ? "Personaje no jugador" : d?.userId ? `Jugador: ${usernames[d.userId] ?? "—"}` : "Personaje jugador"}
                  </p>
                </div>
                {d ? (
                  <dl className="tabular hidden gap-5 text-sm sm:flex">
                    <div className="text-center"><dt className="text-ink-faint">PG</dt><dd className="font-semibold">{d.maxHp}</dd></div>
                    <div className="text-center"><dt className="text-ink-faint">Inic.</dt><dd className="font-semibold">{d.baseInitiative >= 0 ? `+${d.baseInitiative}` : d.baseInitiative}</dd></div>
                  </dl>
                ) : null}
                {isOwner ? (
                  <div className="flex shrink-0 gap-0.5">
                    {d ? <IconButton icon="edit" size="sm" label={`Editar a ${l.characterName}`} onClick={() => { setEditing(d); setFormOpen(true); }} /> : null}
                    <IconButton icon="trash" size="sm" variant="danger" label={`Quitar a ${l.characterName} de la campaña`} onClick={() => setRemoving({ id: l.characterId, name: l.characterName })} />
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
          <Button icon="plus" onClick={() => { setEditing(null); setFormOpen(true); }}>Nuevo personaje</Button>
          <Button variant="secondary" icon="swords" disabled={active.length === 0} onClick={() => setEncounterOpen(true)}>
            Preparar combate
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
          title="La campaña todavía no tiene personajes"
          description={isOwner ? "Creá los personajes de tus jugadores y los PNJ importantes para llevarlos al combate." : "El director de juego todavía no cargó personajes."}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {renderGroup("Personajes jugadores", pcs)}
          {renderGroup("Personajes no jugadores", npcs)}
          {!isOwner ? <p className="text-sm text-ink-faint"><Badge>Solo lectura</Badge> Solo el director de juego edita los personajes.</p> : null}
        </div>
      )}

      <CharacterFormModal open={formOpen} onClose={() => setFormOpen(false)} campaignId={campaignId} members={members} character={editing} onSaved={() => { toast.success(editing ? "Personaje actualizado." : "Personaje creado."); reload(); }} />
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
        title={`¿Quitar a ${removing?.name} de la campaña?`}
        description="El personaje deja de aparecer en esta campaña. Podés volver a agregarlo más adelante."
        confirmLabel="Quitar de la campaña"
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
