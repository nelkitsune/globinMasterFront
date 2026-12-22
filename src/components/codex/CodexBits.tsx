"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { PrereqUI } from "@/api/featsApi";
import { Badge } from "@/components/ui";
import { usePrereqLabel } from "@/components/feats/featDisplay";
import { editionByCode } from "@/lib/codex/editions";
import { cn } from "@/lib/cn";
import type { CodexRule, SourceRef } from "@/types/codex";
import type { EditionCode } from "@/types/content";

/** Insignia de la edición ("PF1", "5e 2024"). */
export function EditionBadge({ edition, className }: { edition: EditionCode | undefined; className?: string }) {
  const t = useTranslations("codex.editions");
  const info = editionByCode(edition);
  if (!info) return null;
  return (
    <span title={t(info.code)} className={cn("inline-flex rounded border border-line-strong px-1.5 text-xs font-semibold text-ink-soft", className)}>
      {info.short}
    </span>
  );
}

/** "Sin datos" en lugar de "—" o "Ninguna", que se confunden con un valor real. */
export function MissingValue() {
  const t = useTranslations("codex");
  return <span className="italic text-ink-faint">{t("missing")}</span>;
}

/** Fuentes como insignias cortas (en las tarjetas de resultados): "PZO1110 pág. 283". */
export function SourceBadges({ sources, max = 3 }: { sources: SourceRef[]; max?: number }) {
  const t = useTranslations("codex");
  if (sources.length === 0) return <span className="text-xs italic text-ink-faint">{t("sources.none")}</span>;
  const shown = sources.slice(0, max);
  return (
    <span className="flex flex-wrap gap-1">
      {shown.map((s) => (
        <span key={s.book} title={s.title} className="rounded bg-parchment px-1.5 py-0.5 text-xs text-ink-soft">
          {s.title}
          {s.pages ? ` · ${t("pageShort", { pages: s.pages })}` : ""}
        </span>
      ))}
      {sources.length > max ? <span className="text-xs text-ink-faint">+{sources.length - max}</span> : null}
    </span>
  );
}

/**
 * Fuentes en la ficha: libro, código y página. Plegable al pie; abierto si hay una sola. Sin fuentes,
 * lo dice en lugar de ocultarlo (es un dato, no un error).
 */
export function SourceList({ sources, edition }: { sources: SourceRef[]; edition?: EditionCode }) {
  const t = useTranslations("codex");
  const te = useTranslations("codex.editions");
  const info = editionByCode(edition);
  return (
    <details open={sources.length <= 1} className="border-t border-line px-5 py-4 text-sm sm:px-8">
      <summary className="cursor-pointer font-semibold text-ink">
        {t("sources.title")} <span className="font-normal text-ink-faint">({t("sources.count", { count: sources.length })})</span>
      </summary>
      {sources.length === 0 ? (
        <p className="mt-2 text-ink-faint">{t("sources.none")}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {sources.map((s) => (
            <li key={s.book} className="text-ink-soft">
              <span className="font-medium text-ink">{s.title}</span>
              <span className="text-ink-faint"> ({s.book})</span>
              {" · "}
              {s.pages ? t("sources.page", { pages: s.pages }) : <span className="italic text-ink-faint">{t("sources.noPage")}</span>}
              {info ? <span className="text-ink-faint"> · {te(info.code)}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

/** Datos estructurados de una regla (aptitudes de armas y armaduras), destacados al principio de la ficha. */
export function RuleStats({ rule }: { rule: CodexRule }) {
  const t = useTranslations("codex.stats");
  const locale = useLocale();
  const hasAbility = rule.abilityBonus != null || rule.abilityPriceGp != null || rule.casterLevel != null;
  const category = [rule.parentCategory?.name, rule.category?.name].filter(Boolean).join(" › ");
  if (!hasAbility && !category) return null;
  return (
    <dl className="grid gap-x-6 gap-y-2 border-b border-line px-5 py-4 sm:grid-cols-3 sm:px-8">
      {category ? (
        <div className="sm:col-span-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{t("category")}</dt>
          <dd className="text-ink">{category}</dd>
        </div>
      ) : null}
      {hasAbility ? (
        <>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
              {rule.abilityPriceGp != null ? t("price") : t("bonus")}
            </dt>
            <dd className="text-xl font-bold text-moss-800">
              {rule.abilityBonus != null ? (
                `+${rule.abilityBonus}`
              ) : rule.abilityPriceGp != null ? (
                t("priceGp", { price: rule.abilityPriceGp.toLocaleString(locale) })
              ) : (
                <MissingValue />
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{t("casterLevel")}</dt>
            <dd className="text-xl font-bold text-ink">{rule.casterLevel ?? <MissingValue />}</dd>
          </div>
        </>
      ) : null}
    </dl>
  );
}

/**
 * Prerrequisitos como grupos: entre grupos rige "y"; dentro de un grupo con varias condiciones, "o"
 * (son alternativas). Antes se mostraban todas juntas y una alternativa parecía obligatoria.
 */
export function PrereqTree({ groups, hrefOf }: { groups: PrereqUI[][]; hrefOf: (featId: number) => string }) {
  const t = useTranslations("codex.prereqTree");
  const label = usePrereqLabel();
  const chip = (p: PrereqUI, i: number) =>
    p.featId ? (
      <Link
        key={i}
        href={hrefOf(p.featId)}
        className="inline-flex rounded-full border border-moss-200 bg-moss-50 px-3 py-1 text-sm font-semibold text-moss-800 hover:border-moss-400"
      >
        {label(p)}
      </Link>
    ) : (
      <span key={i} className="inline-flex rounded-full border border-line-strong bg-parchment px-3 py-1 text-sm font-semibold text-ink-soft">
        {label(p)}
      </span>
    );
  const single = groups.filter((g) => g.length === 1).map((g) => g[0]);
  const alternatives = groups.filter((g) => g.length > 1);
  return (
    <div className="flex flex-col gap-3">
      {single.length > 0 ? (
        <div>
          {alternatives.length > 0 ? <p className="mb-1.5 text-sm font-semibold text-ink-soft">{t("all")}</p> : null}
          <div className="flex flex-wrap gap-2">{single.map(chip)}</div>
        </div>
      ) : null}
      {alternatives.map((g, i) => (
        <div key={i} className="rounded-[var(--radius-control)] border border-dashed border-line-strong p-3">
          <p className="mb-1.5 text-sm font-semibold text-ink-soft">{t("oneOf")}</p>
          <div className="flex flex-wrap gap-2">{g.map(chip)}</div>
        </div>
      ))}
    </div>
  );
}

/** Oficial o casero. */
export function OriginBadge({ official }: { official: boolean }) {
  const t = useTranslations("codex");
  return <Badge tone={official ? "moss" : "brass"}>{official ? t("official") : t("homebrew")}</Badge>;
}
