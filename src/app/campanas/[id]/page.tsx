"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getCampaignById, getCampaignMembers, updateCampaign, type Campaign } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { useAuthStore } from "@/store/useAuthStore";
import { BackLink, Badge, Button, ButtonLink, ConfirmDialog, EmptyState, ErrorState, Icon, Skeleton, TabPanel, Tabs, toast, type TabItem } from "@/components/ui";
import { BrandMark } from "@/components/layout/BrandMark";
import { CampaignFormModal } from "@/components/campaigns/CampaignFormModal";
import { CharactersPanel } from "@/components/campaigns/CharactersPanel";
import { HomebrewPanel } from "@/components/campaigns/HomebrewPanel";
import { MembersPanel } from "@/components/campaigns/MembersPanel";
import { XpPanel } from "@/components/campaigns/XpPanel";

type TabId = "personajes" | "experiencia" | "contenido" | "jugadores";

function InviteCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-control)] border border-brass/40 bg-brass-soft/60 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-brass-deep">Código de invitación</p>
        <p className="tabular font-display text-lg font-bold tracking-wider">{code}</p>
      </div>
      <Button
        size="sm"
        variant="secondary"
        icon={copied ? "check" : "copy"}
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "Copiado" : "Copiar"}
      </Button>
    </div>
  );
}

function CampaignHeader({ c, isOwner, onEdit, onToggleArchive }: { c: Campaign; isOwner: boolean; onEdit: () => void; onToggleArchive: () => void }) {
  return (
    <header className="mb-8 overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
      <div className="relative h-40 bg-moss-800 sm:h-56">
        {c.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.imageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-moss-300/50"><BrandMark size={72} /></div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-brass" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 max-w-2xl">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {isOwner ? <Badge tone="brass">Dirigís esta campaña</Badge> : <Badge tone="moss">Jugás en esta campaña</Badge>}
            {!c.active ? <Badge>Archivada</Badge> : null}
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl">{c.name}</h1>
          {c.game_system || c.setting ? <p className="mt-1 text-lg italic text-ink-soft">{[c.game_system, c.setting].filter(Boolean).join(" · ")}</p> : null}
          {c.description ? <p className="mt-3 whitespace-pre-line text-ink-soft">{c.description}</p> : null}
          <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-faint">
            <Icon name="users" size={16} /> {c.membersCount} {c.membersCount === 1 ? "participante" : "participantes"}
          </p>
        </div>
        {isOwner ? (
          <div className="flex shrink-0 flex-col gap-3">
            {c.joinCode && c.active ? <InviteCode code={c.joinCode} /> : null}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" icon="edit" onClick={onEdit}>Editar</Button>
              <Button variant="ghost" size="sm" icon={c.active ? "archive" : "refresh"} onClick={onToggleArchive}>
                {c.active ? "Archivar" : "Reactivar"}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}

function DetailContent() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const validId = Number.isInteger(id) && id > 0;
  const userId = useAuthStore((s) => s.user?.id);

  const campaign = useAsync(() => getCampaignById(id), [id], { enabled: validId });
  const members = useAsync(() => getCampaignMembers(id), [id], { enabled: validId });
  const [tab, setTab] = useState<TabId>("personajes");
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  if (!validId || campaign.status === 404 || campaign.status === 403) {
    return (
      <EmptyState
        icon="flag"
        title="No encontramos esta campaña"
        description="Puede que haya sido archivada por su director o que no participes de ella."
        action={<ButtonLink href="/campanas">Ver mis campañas</ButtonLink>}
        className="my-12"
      />
    );
  }

  if (campaign.loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-56" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (campaign.error || !campaign.data) return <ErrorState message={campaign.error ?? "Sin datos."} onRetry={campaign.reload} />;

  const c = campaign.data;
  const isOwner = c.ownerId === userId;
  const memberList = members.data ?? [];

  const tabs: TabItem<TabId>[] = [
    { id: "personajes", label: "Personajes" },
    { id: "experiencia", label: "Experiencia" },
    { id: "contenido", label: "Contenido casero" },
    { id: "jugadores", label: "Jugadores", count: memberList.length || undefined },
  ];

  const toggleArchive = async () => {
    setArchiving(true);
    try {
      const updated = await updateCampaign(c.id, { active: !c.active });
      campaign.setData(updated);
      toast.success(updated.active ? "Campaña reactivada." : "Campaña archivada.");
      setArchiveOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setArchiving(false);
    }
  };

  return (
    <>
      <BackLink href="/campanas" label="Campañas" />
      <CampaignHeader c={c} isOwner={isOwner} onEdit={() => setEditOpen(true)} onToggleArchive={() => setArchiveOpen(true)} />

      <Tabs items={tabs} value={tab} onChange={setTab} label="Secciones de la campaña" />
      <TabPanel id="personajes" active={tab === "personajes"}>
        <CharactersPanel campaignId={c.id} isOwner={isOwner} members={memberList} />
      </TabPanel>
      <TabPanel id="experiencia" active={tab === "experiencia"}>
        <XpPanel campaignId={c.id} isOwner={isOwner} />
      </TabPanel>
      <TabPanel id="contenido" active={tab === "contenido"}>
        <HomebrewPanel campaignId={c.id} isOwner={isOwner} />
      </TabPanel>
      <TabPanel id="jugadores" active={tab === "jugadores"}>
        {members.error ? (
          <ErrorState message={members.error} onRetry={members.reload} />
        ) : (
          <MembersPanel
            campaignId={c.id}
            members={memberList}
            isOwner={isOwner}
            currentUserId={userId}
            onChanged={() => {
              members.reload();
              campaign.reload();
            }}
          />
        )}
      </TabPanel>

      {isOwner ? (
        <>
          <CampaignFormModal
            open={editOpen}
            onClose={() => setEditOpen(false)}
            campaign={c}
            onSaved={(updated) => {
              campaign.setData(updated);
              toast.success("Campaña actualizada.");
            }}
          />
          <ConfirmDialog
            open={archiveOpen}
            title={c.active ? "¿Archivar la campaña?" : "¿Reactivar la campaña?"}
            description={
              c.active
                ? "Deja de aparecer entre las activas y el código de invitación deja de funcionar. No se borra nada: podés reactivarla cuando quieras."
                : "Vuelve a aparecer entre tus campañas activas y el código de invitación vuelve a funcionar."
            }
            confirmLabel={c.active ? "Archivar" : "Reactivar"}
            tone={c.active ? "danger" : "primary"}
            loading={archiving}
            onCancel={() => setArchiveOpen(false)}
            onConfirm={toggleArchive}
          />
        </>
      ) : null}
    </>
  );
}

export default function CampaignDetailPage() {
  return (
    <ProtectedRoute>
      <DetailContent />
    </ProtectedRoute>
  );
}
