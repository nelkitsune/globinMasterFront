"use client";

import { AppImage } from "@/components/ui/AppImage";
import Link from "next/link";
import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Campaign } from "@/api/campaignsApi";
import { INTL_TAG, type AppLocale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import { Badge, Icon } from "@/components/ui";
import { BrandMark } from "@/components/layout/BrandMark";

/**
 * Tarjeta de campaña (listado de "Mis campañas" e Inicio). Toda la tarjeta abre la campaña: el
 * link del nombre se estira sobre ella y es el único link. Sin portada no hay bloque de imagen: el
 * emblema va en un círculo junto al nombre. Las archivadas se ven atenuadas.
 */
export function CampaignCard({ c, isOwner, headingLevel = 2 }: { c: Campaign; isOwner: boolean; headingLevel?: 2 | 3 }) {
  const t = useTranslations("campaigns");
  const td = useTranslations("dashboard");
  const locale = useLocale() as AppLocale;
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(INTL_TAG[locale], { day: "numeric", month: "short" }), [locale]);
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const badges = (
    <>
      {isOwner ? <Badge tone="brass">{t("youRun")}</Badge> : null}
      {!c.active ? <Badge>{t("archived")}</Badge> : null}
    </>
  );
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper transition-colors hover:border-moss-400",
        !c.active && "bg-vellum"
      )}
    >
      {c.imageUrl ? (
        <div data-card-cover className={cn("relative aspect-[16/7] overflow-hidden bg-moss-800", !c.active && "opacity-70 grayscale")}>
          <AppImage
            src={c.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={<div className="flex h-full items-center justify-center text-moss-300/60"><BrandMark size={56} /></div>}
          />
          <div className="absolute left-3 top-3 flex gap-1.5">{badges}</div>
        </div>
      ) : (
        <div className="h-1 bg-brass" aria-hidden="true" />
      )}
      <div className="flex flex-1 gap-3 p-5">
        {c.imageUrl ? null : (
          <span
            data-card-emblem
            aria-hidden="true"
            className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-moss-800 text-moss-300", !c.active && "opacity-70 grayscale")}
          >
            <BrandMark size={24} />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {c.imageUrl || (!isOwner && c.active) ? null : <div className="flex flex-wrap gap-1.5">{badges}</div>}
          <Heading className="font-display text-xl font-bold group-hover:text-moss-700">
            <Link href={ROUTES.campaign(c.id)} className="after:absolute after:inset-0 after:content-['']">
              {c.name}
            </Link>
          </Heading>
          {c.game_system || c.setting ? (
            <p className="text-sm italic text-ink-faint">{[c.game_system, c.setting].filter(Boolean).join(" · ")}</p>
          ) : null}
          {c.description ? <p className="line-clamp-2 text-ink-soft">{c.description}</p> : null}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2 text-sm text-ink-faint">
            <span className="flex items-center gap-1.5">
              <Icon name="users" size={16} />
              {t("members", { count: c.membersCount ?? 0 })}
            </span>
            {c.lastOpenedAt ? <span>{td("openedAt", { date: dateFormat.format(new Date(c.lastOpenedAt)) })}</span> : null}
          </div>
        </div>
      </div>
    </article>
  );
}
