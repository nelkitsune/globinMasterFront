"use client";

import { AppImage } from "@/components/ui/AppImage";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Campaign } from "@/api/campaignsApi";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import { Badge, Icon } from "@/components/ui";
import { BrandMark } from "@/components/layout/BrandMark";

/**
 * Tarjeta de campaña (listado de "Mis campañas" y dashboard). Toda la tarjeta abre la campaña
 * (el link del título se estira sobre ella) y "Participantes" lleva directo a esa pestaña.
 * Las archivadas se ven atenuadas.
 */
export function CampaignCard({ c, isOwner, headingLevel = 2 }: { c: Campaign; isOwner: boolean; headingLevel?: 2 | 3 }) {
  const t = useTranslations("campaigns");
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper transition-colors hover:border-moss-400",
        !c.active && "bg-vellum"
      )}
    >
      <div className={cn("relative aspect-[16/7] overflow-hidden bg-moss-800", !c.active && "opacity-70 grayscale")}>
        {c.imageUrl ? (
          <AppImage
            src={c.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={<CoverPlaceholder />}
          />
        ) : (
          <CoverPlaceholder />
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {isOwner ? <Badge tone="brass">{t("youRun")}</Badge> : null}
          {!c.active ? <Badge>{t("archived")}</Badge> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <Heading className="font-display text-xl font-bold group-hover:text-moss-700">
          <Link href={ROUTES.campaign(c.id)} className="after:absolute after:inset-0 after:content-['']">
            {c.name}
          </Link>
        </Heading>
        {c.game_system || c.setting ? (
          <p className="text-sm italic text-ink-faint">{[c.game_system, c.setting].filter(Boolean).join(" · ")}</p>
        ) : null}
        {c.description ? <p className="line-clamp-2 text-ink-soft">{c.description}</p> : null}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-sm">
          <span className="flex items-center gap-1.5 text-ink-faint">
            <Icon name="users" size={16} />
            {t("members", { count: c.membersCount ?? 0 })}
          </span>
          <Link
            href={ROUTES.campaign(c.id, "jugadores")}
            aria-label={t("participantsAria", { name: c.name })}
            className="relative z-10 rounded-[var(--radius-control)] px-2 py-1 font-semibold text-moss-700 hover:bg-moss-50"
          >
            {t("participants")}
          </Link>
        </div>
      </div>
    </article>
  );
}

function CoverPlaceholder() {
  return (
    <div className="flex h-full items-center justify-center text-moss-300/60">
      <BrandMark size={56} />
    </div>
  );
}
