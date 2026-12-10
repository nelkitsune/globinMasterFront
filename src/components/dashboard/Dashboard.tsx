"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getMyCampaignsFiltered, getRecentCampaigns, type Campaign } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { INTL_TAG, type AppLocale } from "@/i18n/config";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, Button, EmptyState, ErrorState, Icon, Skeleton, toast } from "@/components/ui";
import { ToolCards } from "@/components/workspace/ToolCards";
import { CampaignCard } from "@/components/campaigns/CampaignCard";
import { CampaignFormModal } from "@/components/campaigns/CampaignFormModal";
import { JoinCampaignModal } from "@/components/campaigns/JoinCampaignModal";

const ACTIVE_LIMIT = 6;
const RECENT_LIMIT = 4;

function RecentCampaigns({ items, dateFormat }: { items: Campaign[]; dateFormat: Intl.DateTimeFormat }) {
  const t = useTranslations("dashboard");
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((c) => (
        <li key={c.id}>
          <Link
            href={ROUTES.campaign(c.id)}
            className="flex h-full flex-col gap-1 rounded-[var(--radius-card)] border border-line bg-paper p-4 transition-colors hover:border-moss-400 hover:bg-vellum"
          >
            <span className="flex items-start justify-between gap-2">
              <span className="font-display text-lg font-bold leading-tight">{c.name}</span>
              {!c.active ? <Badge>{t("archived")}</Badge> : null}
            </span>
            {c.game_system ? <span className="text-sm italic text-ink-faint">{c.game_system}</span> : null}
            {c.lastOpenedAt ? (
              <span className="mt-auto pt-1 text-xs text-ink-faint">
                {t("openedAt", { date: dateFormat.format(new Date(c.lastOpenedAt)) })}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SectionTitle({ id, children, action }: { id: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <h2 id={id} className="text-2xl font-bold">{children}</h2>
      {action}
    </div>
  );
}

/**
 * Inicio con sesión: campañas primero (las últimas abiertas y las activas), después las
 * herramientas de mesa y, al final y discreta, la biblioteca.
 * `fallback` es la portada: se muestra si resulta que la sesión ya no es válida.
 */
export function Dashboard({ fallback }: { fallback: ReactNode }) {
  const t = useTranslations("dashboard");
  const tc = useTranslations("campaigns");
  const tn = useTranslations("nav");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const enabled = hydrated && isAuthenticated;
  const recent = useAsync(() => getRecentCampaigns(RECENT_LIMIT), [], { enabled });
  const active = useAsync(() => getMyCampaignsFiltered("active"), [], { enabled });
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(INTL_TAG[locale], { day: "numeric", month: "short" }), [locale]);

  if (hydrated && !isAuthenticated) return <>{fallback}</>;

  const activeList = active.data ?? [];

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {user ? t("greeting", { name: user.username || user.email }) : tn("home")}
          </h1>
          <p className="mt-2 text-lg text-ink-soft">{t("description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon="key" onClick={() => setJoinOpen(true)}>{tc("joinWithCode")}</Button>
          <Button icon="plus" onClick={() => setCreateOpen(true)}>{tc("new")}</Button>
        </div>
      </header>

      <section aria-labelledby="dash-recientes">
        <SectionTitle id="dash-recientes">{t("recentTitle")}</SectionTitle>
        {!enabled || recent.loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-24" />)}
          </div>
        ) : recent.error ? (
          <ErrorState message={recent.error} onRetry={recent.reload} />
        ) : (recent.data ?? []).length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-dashed border-line-strong bg-vellum/60 px-4 py-5 text-ink-soft">
            {t("recentEmpty")}
          </p>
        ) : (
          <RecentCampaigns items={recent.data ?? []} dateFormat={dateFormat} />
        )}
      </section>

      <section aria-labelledby="dash-activas">
        <SectionTitle
          id="dash-activas"
          action={
            <Link href={ROUTES.campaigns} className="inline-flex items-center gap-1 font-semibold text-moss-700 hover:underline">
              {t("viewAll")}
              <Icon name="chevronRight" size={16} />
            </Link>
          }
        >
          {t("activeTitle")}
        </SectionTitle>
        {!enabled || active.loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-64" />)}
          </div>
        ) : active.error ? (
          <ErrorState message={active.error} onRetry={active.reload} />
        ) : activeList.length === 0 ? (
          <EmptyState
            icon="flag"
            headingLevel={3}
            title={t("activeEmptyTitle")}
            description={t("activeEmptyDescription")}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon="plus" onClick={() => setCreateOpen(true)}>{tc("new")}</Button>
                <Button variant="secondary" icon="key" onClick={() => setJoinOpen(true)}>{tc("joinWithCode")}</Button>
              </div>
            }
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeList.slice(0, ACTIVE_LIMIT).map((c) => (
              <li key={c.id}>
                <CampaignCard c={c} isOwner={c.ownerId === user?.id} headingLevel={3} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="dash-herramientas">
        <SectionTitle id="dash-herramientas">{t("toolsTitle")}</SectionTitle>
        <ToolCards headingLevel={3} />
      </section>

      <nav aria-label={tn("library")} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-6 text-sm text-ink-faint">
        <span>{t("libraryLine")}</span>
        <Link href={ROUTES.library.pathfinder} className="font-semibold text-moss-700 hover:underline">{tn("pathfinder")}</Link>
        <Link href={ROUTES.library.dnd} className="font-semibold text-moss-700 hover:underline">{tn("dnd")}</Link>
        <Link href={ROUTES.library.others} className="font-semibold text-moss-700 hover:underline">{tn("otherSystems")}</Link>
      </nav>

      <CampaignFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(c) => {
          toast.success(tc("created"));
          router.push(ROUTES.campaign(c.id));
        }}
      />
      <JoinCampaignModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoined={(c) => {
          toast.success(tc("joined", { name: c.name }));
          router.push(ROUTES.campaign(c.id));
        }}
      />
    </div>
  );
}
