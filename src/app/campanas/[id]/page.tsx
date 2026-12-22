"use client";

import { AppImage } from "@/components/ui/AppImage";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getCampaignById, getCampaignMembers, leaveCampaign, markCampaignOpened, regenerateJoinCode, updateCampaign, type Campaign } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { useAuthStore } from "@/store/useAuthStore";
import { BackLink, Badge, Button, ButtonLink, ConfirmDialog, EmptyState, ErrorState, Icon, Skeleton, TabPanel, Tabs, toast, type TabItem } from "@/components/ui";
import { BrandMark } from "@/components/layout/BrandMark";
import { CampaignFormModal } from "@/components/campaigns/CampaignFormModal";
import { CharactersPanel } from "@/components/campaigns/CharactersPanel";
import { CampaignTools } from "@/components/campaigns/CampaignTools";
import { HomebrewPanel } from "@/components/campaigns/HomebrewPanel";
import { MembersPanel } from "@/components/campaigns/MembersPanel";
import { XpPanel } from "@/components/campaigns/XpPanel";
import { TreasuryPanel } from "@/components/treasury/TreasuryPanel";
import { CampaignCraftingPanel } from "@/components/crafting/campaign/CampaignCraftingPanel";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { ROUTES, type CampaignTab } from "@/lib/routes";

type TabId = CampaignTab;
const TAB_IDS: TabId[] = ["personajes", "tesoreria", "fabricacion", "experiencia", "contenido", "jugadores"];
const isTabId = (v: string | null): v is TabId => v !== null && (TAB_IDS as string[]).includes(v);

function InviteCode({ code, onRegenerate }: { code: string; onRegenerate: () => void }) {
  const t = useTranslations("campaigns");
  const { copied, copy } = useCopyToClipboard();
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-control)] border border-brass/40 bg-brass-soft/60 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-brass-deep">{t("inviteCode")}</p>
        <p className="tabular font-display text-lg font-bold tracking-wider">{code}</p>
      </div>
      <Button
        size="sm"
        variant="secondary"
        icon={copied ? "check" : "copy"}
        onClick={() => copy(code)}
      >
        {copied ? t("copied") : t("copy")}
      </Button>
      <Button size="sm" variant="ghost" icon="refresh" onClick={onRegenerate}>
        {t("newCode")}
      </Button>
    </div>
  );
}

type HeaderProps = {
  c: Campaign;
  isOwner: boolean;
  onEdit: () => void;
  onToggleArchive: () => void;
  onRegenerate: () => void;
  onLeave: () => void;
};

function CampaignHeader({ c, isOwner, onEdit, onToggleArchive, onRegenerate, onLeave }: HeaderProps) {
  const t = useTranslations("campaigns");
  return (
    <header className="mb-8 overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
      <div className="relative h-40 bg-moss-800 sm:h-56">
        {c.imageUrl ? (
          <AppImage
            src={c.imageUrl}
            alt=""
            fill
            priority
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="object-cover"
            fallback={<div className="flex h-full items-center justify-center text-moss-300/50"><BrandMark size={72} /></div>}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-moss-300/50"><BrandMark size={72} /></div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-brass" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 max-w-2xl">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {isOwner ? <Badge tone="brass">{t("youRunThis")}</Badge> : <Badge tone="moss">{t("youPlayThis")}</Badge>}
            {!c.active ? <Badge>{t("archived")}</Badge> : null}
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl">{c.name}</h1>
          {c.game_system || c.setting ? <p className="mt-1 text-lg italic text-ink-soft">{[c.game_system, c.setting].filter(Boolean).join(" · ")}</p> : null}
          {c.description ? <p className="mt-3 whitespace-pre-line text-ink-soft">{c.description}</p> : null}
          <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-faint">
            <Icon name="users" size={16} /> {t("members", { count: c.membersCount ?? 0 })}
          </p>
        </div>
        {isOwner ? (
          <div className="flex shrink-0 flex-col gap-3">
            {c.joinCode && c.active ? <InviteCode code={c.joinCode} onRegenerate={onRegenerate} /> : null}
            <div className="flex flex-wrap gap-2">
              {c.active ? <Button variant="secondary" size="sm" icon="edit" onClick={onEdit}>{t("edit")}</Button> : null}
              <Button variant="ghost" size="sm" icon={c.active ? "archive" : "refresh"} onClick={onToggleArchive}>
                {c.active ? t("archive") : t("reactivate")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="shrink-0">
            <Button variant="ghost" size="sm" icon="logout" onClick={onLeave}>{t("leave")}</Button>
          </div>
        )}
      </div>
    </header>
  );
}

function DetailContent() {
  const t = useTranslations("campaigns");
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const validId = Number.isInteger(id) && id > 0;
  const userId = useAuthStore((s) => s.user?.id);
  const router = useRouter();

  const campaign = useAsync(() => getCampaignById(id), [id], { enabled: validId });
  const members = useAsync(() => getCampaignMembers(id), [id], { enabled: validId });
  // La pestaña vive en ?tab= para poder enlazar directo a una sección (por ejemplo, Participantes).
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const tabParam = searchParams.get("tab");
  const tab: TabId = isTabId(tabParam) ? tabParam : "personajes";
  const setTab = (next: TabId) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "personajes") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [confirm, setConfirm] = useState<"leave" | "regenerate" | null>(null);
  const [busy, setBusy] = useState(false);

  // Registra la apertura para "últimas campañas usadas" del dashboard. Si falla, no molesta.
  const loaded = Boolean(campaign.data);
  useEffect(() => {
    if (loaded && validId) markCampaignOpened(id).catch(() => undefined);
  }, [loaded, validId, id]);

  if (!validId || campaign.status === 404 || campaign.status === 403) {
    return (
      <EmptyState
        icon="flag"
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={<ButtonLink href={ROUTES.campaigns}>{t("viewMine")}</ButtonLink>}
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
  if (campaign.error || !campaign.data) return <ErrorState message={campaign.error ?? t("noData")} onRetry={campaign.reload} />;

  const c = campaign.data;
  const isOwner = c.ownerId === userId;
  // Una campaña archivada es de solo lectura (el backend rechaza los cambios) hasta reactivarla.
  const canEdit = isOwner && c.active;
  const memberList = members.data ?? [];

  const tabs: TabItem<TabId>[] = [
    { id: "personajes", label: t("tabs.characters") },
    { id: "tesoreria", label: t("tabs.treasury") },
    { id: "fabricacion", label: t("tabs.crafting") },
    { id: "experiencia", label: t("tabs.experience") },
    { id: "contenido", label: t("tabs.homebrew") },
    { id: "jugadores", label: t("tabs.players"), count: memberList.length || undefined },
  ];

  const toggleArchive = async () => {
    setArchiving(true);
    try {
      const updated = await updateCampaign(c.id, { active: !c.active });
      campaign.setData(updated);
      toast.success(updated.active ? t("reactivated") : t("archivedToast"));
      setArchiveOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setArchiving(false);
    }
  };

  const confirmAction = async () => {
    setBusy(true);
    try {
      if (confirm === "leave") {
        await leaveCampaign(c.id);
        useWorkspaceStore.getState().closeCampaignWindows(c.id);
        toast.success(t("left", { name: c.name }));
        router.replace(ROUTES.campaigns);
      } else if (confirm === "regenerate") {
        campaign.setData(await regenerateJoinCode(c.id));
        toast.success(t("codeRegenerated"));
      }
      setConfirm(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <BackLink href={ROUTES.campaigns} label={t("title")} />
      <CampaignHeader
        c={c}
        isOwner={isOwner}
        onEdit={() => setEditOpen(true)}
        onToggleArchive={() => setArchiveOpen(true)}
        onRegenerate={() => setConfirm("regenerate")}
        onLeave={() => setConfirm("leave")}
      />
      <CampaignTools campaignId={c.id} campaignName={c.name} isOwner={isOwner} />
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === "leave" ? t("leaveTitle") : t("newCodeTitle")}
        description={confirm === "leave" ? t("leaveDescription") : t("newCodeDescription")}
        confirmLabel={confirm === "leave" ? t("leave") : t("newCode")}
        tone={confirm === "leave" ? "danger" : "primary"}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={confirmAction}
      />

      <Tabs items={tabs} value={tab} onChange={setTab} label={t("sections")} />
      <TabPanel id="personajes" active={tab === "personajes"}>
        <CharactersPanel campaignId={c.id} isOwner={canEdit} active={c.active} userId={userId} members={memberList} />
      </TabPanel>
      <TabPanel id="tesoreria" active={tab === "tesoreria"}>
        {tab === "tesoreria" ? <TreasuryPanel campaignId={c.id} /> : null}
      </TabPanel>
      <TabPanel id="fabricacion" active={tab === "fabricacion"}>
        {tab === "fabricacion" ? <CampaignCraftingPanel campaignId={c.id} active={c.active} /> : null}
      </TabPanel>
      <TabPanel id="experiencia" active={tab === "experiencia"}>
        <XpPanel campaignId={c.id} isOwner={canEdit} />
      </TabPanel>
      <TabPanel id="contenido" active={tab === "contenido"}>
        <HomebrewPanel campaignId={c.id} isOwner={canEdit} edition={c.edition} />
      </TabPanel>
      <TabPanel id="jugadores" active={tab === "jugadores"}>
        {members.error ? (
          <ErrorState message={members.error} onRetry={members.reload} />
        ) : (
          <MembersPanel
            campaignId={c.id}
            members={memberList}
            isOwner={canEdit}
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
              toast.success(t("updated"));
            }}
          />
          <ConfirmDialog
            open={archiveOpen}
            title={c.active ? t("archiveTitle") : t("reactivateTitle")}
            description={c.active ? t("archiveDescription") : t("reactivateDescription")}
            confirmLabel={c.active ? t("archive") : t("reactivate")}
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
      <Suspense>
        <DetailContent />
      </Suspense>
    </ProtectedRoute>
  );
}
