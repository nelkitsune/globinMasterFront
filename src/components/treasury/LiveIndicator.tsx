"use client";

import { useTranslations } from "next-intl";
import type { TreasuryStreamStatus } from "@/hooks/useTreasuryStream";
import { cn } from "@/lib/cn";

const DOT: Record<TreasuryStreamStatus, string> = {
  live: "bg-moss-600",
  connecting: "bg-brass-deep animate-pulse motion-reduce:animate-none",
  polling: "bg-ink-faint",
};

/** Estado del tiempo real: "En vivo", "Conectando…" o "Se actualiza cada 30 s". */
export function LiveIndicator({ status, className }: { status: TreasuryStreamStatus; className?: string }) {
  const t = useTranslations("treasury.live");
  return (
    <span role="status" className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft", className)} title={t(`${status}Hint`)}>
      <span aria-hidden className={cn("size-2 rounded-full", DOT[status])} />
      {t(status)}
    </span>
  );
}
