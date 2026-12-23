"use client";

import { useTranslations } from "next-intl";
import type { Campaign } from "@/api/campaignsApi";
import { AppImage } from "@/components/ui/AppImage";
import { Badge, Button, Icon } from "@/components/ui";
import { BrandMark } from "@/components/layout/BrandMark";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { CampaignTools } from "./CampaignTools";

function InviteCode({ code, onRegenerate }: { code: string; onRegenerate: () => void }) {
  const t = useTranslations("campaigns");
  const { copied, copy } = useCopyToClipboard();
  return (
    <div className="rounded-[var(--radius-control)] border border-brass/40 bg-brass-soft/60 px-3 py-2">
      <p className="whitespace-nowrap text-xs text-brass-deep">{t("inviteCode")}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="tabular whitespace-nowrap font-display text-lg font-bold tracking-wider">{code}</p>
        <Button size="sm" variant="secondary" icon={copied ? "check" : "copy"} onClick={() => copy(code)}>
          {copied ? t("copied") : t("copy")}
        </Button>
      </div>
      <button
        type="button"
        onClick={onRegenerate}
        className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-moss-700 underline-offset-2 hover:underline"
      >
        <Icon name="refresh" size={14} />
        {t("newCode")}
      </button>
    </div>
  );
}

type Props = {
  c: Campaign;
  isOwner: boolean;
  onEdit: () => void;
  onToggleArchive: () => void;
  onRegenerate: () => void;
  onLeave: () => void;
};

/**
 * Cabecera de la campaña: título, código y acciones arriba, y las herramientas de mesa en una franja
 * abajo. Sin portada no hay banner: el emblema va en un círculo junto al título, para que en el
 * celular los personajes entren en la primera pantalla.
 */
export function CampaignHeader({ c, isOwner, onEdit, onToggleArchive, onRegenerate, onLeave }: Props) {
  const t = useTranslations("campaigns");
  const emblem = (
    <div className="flex h-full items-center justify-center text-moss-300/50"><BrandMark size={56} /></div>
  );
  return (
    <header className="mb-5 overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper sm:mb-8">
      {c.imageUrl ? (
        <div data-campaign-banner className="relative h-28 bg-moss-800 sm:h-40">
          <AppImage src={c.imageUrl} alt="" fill priority sizes="(min-width: 1152px) 1152px, 100vw" className="object-cover" fallback={emblem} />
          <div className="absolute inset-x-0 bottom-0 h-1 bg-brass" aria-hidden="true" />
        </div>
      ) : (
        <div className="h-1 bg-brass" aria-hidden="true" />
      )}
      <div className="flex flex-col gap-5 p-4 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 max-w-2xl gap-4">
          {c.imageUrl ? null : (
            <span data-campaign-emblem aria-hidden="true" className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-full bg-moss-800 text-moss-300 sm:flex">
              <BrandMark size={30} />
            </span>
          )}
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {isOwner ? <Badge tone="brass">{t("youRunThis")}</Badge> : <Badge tone="moss">{t("youPlayThis")}</Badge>}
              {!c.active ? <Badge>{t("archived")}</Badge> : null}
            </div>
            <h1 className="break-words text-3xl font-bold sm:text-4xl">{c.name}</h1>
            {c.game_system || c.setting ? <p className="mt-1 text-lg italic text-ink-soft">{[c.game_system, c.setting].filter(Boolean).join(" · ")}</p> : null}
            {c.description ? <p className="mt-2 whitespace-pre-line text-ink-soft">{c.description}</p> : null}
            <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-faint">
              <Icon name="users" size={16} /> {t("members", { count: c.membersCount ?? 0 })}
            </p>
          </div>
        </div>
        {isOwner ? (
          <div className="flex shrink-0 flex-col gap-3 lg:items-end">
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
      <CampaignTools campaignId={c.id} campaignName={c.name} isOwner={isOwner} bare />
    </header>
  );
}
