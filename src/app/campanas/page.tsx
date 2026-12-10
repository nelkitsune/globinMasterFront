"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getMyCampaignsFiltered, type CampaignFilterStatus } from "@/api/campaignsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/lib/cn";
import { Button, EmptyState, ErrorState, PageHeader, SearchInput, Skeleton, toast } from "@/components/ui";
import { CampaignCard } from "@/components/campaigns/CampaignCard";
import { CampaignFormModal } from "@/components/campaigns/CampaignFormModal";
import { JoinCampaignModal } from "@/components/campaigns/JoinCampaignModal";
import { ROUTES } from "@/lib/routes";

const FILTERS: CampaignFilterStatus[] = ["active", "archived", "all"];

function CampanasContent() {
  const t = useTranslations("campaigns");
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const [status, setStatus] = useState<CampaignFilterStatus>("active");
  const [query, setQuery] = useState("");
  const name = useDebouncedValue(query.trim(), 300);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  // Se traen todas una vez (la búsqueda por nombre sigue en el servidor) y el estado se filtra
  // acá, para mostrar el total de cada pestaña. En "Todas", las archivadas van al final.
  const campaigns = useAsync(() => getMyCampaignsFiltered("all", name), [name]);
  const all = campaigns.data ?? [];
  const counts: Record<CampaignFilterStatus, number> = {
    active: all.filter((c) => c.active).length,
    archived: all.filter((c) => !c.active).length,
    all: all.length,
  };
  const list =
    status === "all"
      ? [...all.filter((c) => c.active), ...all.filter((c) => !c.active)]
      : all.filter((c) => c.active === (status === "active"));

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("indexDescription")}
        actions={
          <>
            <Button variant="secondary" icon="key" onClick={() => setJoinOpen(true)}>{t("joinWithCode")}</Button>
            <Button icon="plus" onClick={() => setCreateOpen(true)}>{t("new")}</Button>
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label={t("status")} className="inline-flex rounded-[var(--radius-control)] border border-line-strong bg-paper p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={status === f}
              onClick={() => setStatus(f)}
              className={cn(
                "rounded-[5px] px-3.5 py-1.5 text-sm font-semibold transition-colors",
                status === f ? "bg-moss-600 text-vellum" : "text-ink-soft hover:text-ink"
              )}
            >
              {t(`filters.${f}`)}
              {campaigns.data ? <span className="tabular">{` (${counts[f]})`}</span> : null}
            </button>
          ))}
        </div>
        <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("searchLabel")} className="sm:w-72" />
      </div>

      {campaigns.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-72" />)}
        </div>
      ) : campaigns.error ? (
        <ErrorState message={campaigns.error} onRetry={campaigns.reload} />
      ) : list.length === 0 ? (
        name ? (
          <EmptyState icon="search" title={t("noMatch", { q: name })} />
        ) : status === "archived" ? (
          <EmptyState icon="archive" title={t("noArchived")} />
        ) : (
          <EmptyState
            icon="flag"
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon="plus" onClick={() => setCreateOpen(true)}>{t("new")}</Button>
                <Button variant="secondary" icon="key" onClick={() => setJoinOpen(true)}>{t("joinWithCode")}</Button>
              </div>
            }
          />
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <li key={c.id}>
              <CampaignCard c={c} isOwner={c.ownerId === userId} />
            </li>
          ))}
        </ul>
      )}

      <CampaignFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(c) => {
          toast.success(t("created"));
          router.push(ROUTES.campaign(c.id));
        }}
      />
      <JoinCampaignModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoined={(c) => {
          toast.success(t("joined", { name: c.name }));
          router.push(ROUTES.campaign(c.id));
        }}
      />
    </>
  );
}

export default function CampanasPage() {
  return (
    <ProtectedRoute>
      <CampanasContent />
    </ProtectedRoute>
  );
}
