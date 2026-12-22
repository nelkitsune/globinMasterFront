"use client";

import { useTranslations } from "next-intl";
import { Badge, EmptyState } from "@/components/ui";
import { hoursOf, progressPercent, statusTone } from "@/lib/crafting/campaign";
import type { ProjectSummary } from "@/types/craftingCampaign";

/** Lista de fabricaciones (en curso o terminadas); elegir una abre su detalle. */
export function ProjectList({ projects, empty, onOpen }: {
  projects: ProjectSummary[];
  empty: string;
  onOpen: (id: number) => void;
}) {
  const t = useTranslations("crafting.campaign");
  if (!projects.length) return <EmptyState icon="hammer" title={empty} headingLevel={3} />;
  return (
    <ul className="flex flex-col gap-2">
      {projects.map((p) => {
        const time = hoursOf(p);
        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onOpen(p.id)}
              className="flex w-full flex-col gap-1 rounded-[var(--radius-card)] border border-line bg-vellum p-3 text-left transition-colors hover:border-moss-400 focus-visible:outline-2 focus-visible:outline-moss-500"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{p.name}</span>
                <Badge tone={statusTone(p.status)}>{t(`status.${p.status}`)}</Badge>
                <span className="text-sm text-ink-faint">{p.characterName} · {t(`kind.${p.kind}`)}</span>
                {p.rulesetName ? <Badge tone="brass">{t("list.ruleset", { name: p.rulesetName })}</Badge> : null}
              </span>
              {p.targetUnits > 0 ? (
                <span className="text-sm text-ink-soft">
                  {t("list.progress", { value: progressPercent(p) })}
                  {time ? ` · ${t("list.hours", { done: time.done, total: time.total })}` : ""}
                  {p.owed.num > 0 ? ` · ${t("list.owed", { owed: p.owed.text })}` : ""}
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
