"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getMyCampaignsFiltered, type Campaign, type CampaignFilterStatus } from "@/api/campaignsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/lib/cn";
import { Badge, Button, EmptyState, ErrorState, Icon, PageHeader, SearchInput, Skeleton, toast } from "@/components/ui";
import { BrandMark } from "@/components/layout/BrandMark";
import { CampaignFormModal } from "@/components/campaigns/CampaignFormModal";
import { JoinCampaignModal } from "@/components/campaigns/JoinCampaignModal";

const FILTERS: Array<{ id: CampaignFilterStatus; label: string }> = [
  { id: "active", label: "Activas" },
  { id: "archived", label: "Archivadas" },
  { id: "all", label: "Todas" },
];

function CampaignCard({ c, isOwner }: { c: Campaign; isOwner: boolean }) {
  return (
    <Link
      href={`/campanas/${c.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper transition-colors hover:border-moss-400"
    >
      <div className="relative aspect-[16/7] overflow-hidden bg-moss-800">
        {c.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.imageUrl} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full items-center justify-center text-moss-300/60">
            <BrandMark size={56} />
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {isOwner ? <Badge tone="brass">Dirigís</Badge> : null}
          {!c.active ? <Badge>Archivada</Badge> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <h2 className="font-display text-xl font-bold group-hover:text-moss-700">{c.name}</h2>
        {c.game_system || c.setting ? (
          <p className="text-sm italic text-ink-faint">{[c.game_system, c.setting].filter(Boolean).join(" · ")}</p>
        ) : null}
        {c.description ? <p className="line-clamp-2 text-ink-soft">{c.description}</p> : null}
        <p className="mt-auto flex items-center gap-1.5 pt-2 text-sm text-ink-faint">
          <Icon name="users" size={16} />
          {c.membersCount} {c.membersCount === 1 ? "participante" : "participantes"}
        </p>
      </div>
    </Link>
  );
}

function CampanasContent() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const [status, setStatus] = useState<CampaignFilterStatus>("active");
  const [query, setQuery] = useState("");
  const name = useDebouncedValue(query.trim(), 300);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const campaigns = useAsync(() => getMyCampaignsFiltered(status, name), [status, name]);
  const list = campaigns.data ?? [];

  return (
    <>
      <PageHeader
        title="Campañas"
        description="Las campañas que dirigís y en las que jugás."
        actions={
          <>
            <Button variant="secondary" icon="key" onClick={() => setJoinOpen(true)}>Unirme con código</Button>
            <Button icon="plus" onClick={() => setCreateOpen(true)}>Nueva campaña</Button>
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Estado" className="inline-flex rounded-[var(--radius-control)] border border-line-strong bg-paper p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={status === f.id}
              onClick={() => setStatus(f.id)}
              className={cn(
                "rounded-[5px] px-3.5 py-1.5 text-sm font-semibold transition-colors",
                status === f.id ? "bg-moss-600 text-vellum" : "text-ink-soft hover:text-ink"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre…" aria-label="Buscar campañas" className="sm:w-72" />
      </div>

      {campaigns.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-72" />)}
        </div>
      ) : campaigns.error ? (
        <ErrorState message={campaigns.error} onRetry={campaigns.reload} />
      ) : list.length === 0 ? (
        name ? (
          <EmptyState icon="search" title={`Ninguna campaña coincide con “${name}”`} />
        ) : status === "archived" ? (
          <EmptyState icon="archive" title="No tenés campañas archivadas" />
        ) : (
          <EmptyState
            icon="flag"
            title="Todavía no participás de ninguna campaña"
            description="Creá una para dirigirla o unite a la de tu grupo con el código de invitación."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon="plus" onClick={() => setCreateOpen(true)}>Nueva campaña</Button>
                <Button variant="secondary" icon="key" onClick={() => setJoinOpen(true)}>Unirme con código</Button>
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
          toast.success("Campaña creada.");
          router.push(`/campanas/${c.id}`);
        }}
      />
      <JoinCampaignModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoined={(c) => {
          toast.success(`Te uniste a ${c.name}.`);
          router.push(`/campanas/${c.id}`);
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
