"use client";

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getCampaignById, getCampaignMembers, leaveCampaign, markCampaignOpened, regenerateJoinCode, updateCampaign } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { useAuthStore } from "@/store/useAuthStore";
import { BackLink, ButtonLink, ConfirmDialog, EmptyState, ErrorState, Skeleton, TabPanel, Tabs, toast, type TabItem } from "@/components/ui";
import { CampaignFormModal } from "@/components/campaigns/CampaignFormModal";
import { CharactersPanel } from "@/components/campaigns/CharactersPanel";
import { CampaignHeader } from "@/components/campaigns/CampaignHeader";
import { HomebrewPanel } from "@/components/campaigns/HomebrewPanel";
import { MembersPanel } from "@/components/campaigns/MembersPanel";
import { XpPanel } from "@/components/campaigns/XpPanel";
import { TreasuryPanel } from "@/components/treasury/TreasuryPanel";
import { CampaignCraftingPanel } from "@/components/crafting/campaign/CampaignCraftingPanel";
import { ROUTES, type CampaignTab } from "@/lib/routes";

type TabId = CampaignTab;
const TAB_IDS: TabId[] = ["personajes", "tesoreria", "fabricacion", "experiencia", "contenido", "jugadores"];
const isTabId = (v: string | null): v is TabId => v !== null && (TAB_IDS as string[]).includes(v);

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
