"use client";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSpellClasses, getSpellsByClass, type Spell } from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { cn } from "@/lib/cn";
import { ButtonLink, EmptyState, ErrorState, PageHeader, SearchInput, Skeleton } from "@/components/ui";
import { SpellList } from "@/components/spells/SpellList";
import { ROUTES } from "@/lib/routes";

const LEVELS = Array.from({ length: 10 }, (_, i) => i);

export default function SpellClassPage() {
  const t = useTranslations("spells");
  const locale = useLocale();
  const params = useParams<{ id: string }>();
  const classId = Number(params?.id);
  const validId = Number.isInteger(classId) && classId > 0;

  const classes = useAsync(getSpellClasses, []);
  const spells = useAsync(() => getSpellsByClass(classId), [classId], { enabled: validId });
  const [level, setLevel] = useState<number | "all">("all");
  const [filter, setFilter] = useState("");

  const spellClass = classes.data?.find((c) => c.id === classId);
  const levelOf = useMemo(() => {
    const code = spellClass?.code;
    return (spell: { classLevels?: Record<string, number> }) => (code ? spell.classLevels?.[code] : undefined);
  }, [spellClass?.code]);

  const byLevel = useMemo(() => {
    const term = filter.trim().toLowerCase();
    const groups = new Map<number, Spell[]>();
    for (const spell of spells.data ?? []) {
      if (term && ![spell.name, spell.alternateName ?? ""].some((n) => n.toLowerCase().includes(term))) continue;
      const lvl = levelOf(spell);
      if (lvl === undefined || (level !== "all" && lvl !== level)) continue;
      groups.set(lvl, [...(groups.get(lvl) ?? []), spell]);
    }
    for (const list of groups.values()) list.sort((a, b) => a.name.localeCompare(b.name, locale));
    return [...groups.entries()].sort(([a], [b]) => a - b);
  }, [spells.data, filter, level, levelOf, locale]);

  const availableLevels = useMemo(
    () => new Set((spells.data ?? []).map((s) => levelOf(s)).filter((l): l is number => l !== undefined)),
    [spells.data, levelOf]
  );

  if (!validId || (classes.data && !spellClass)) {
    return (
      <EmptyState
        icon="sparkles"
        title={t("classNotFound")}
        action={<ButtonLink href={ROUTES.pf.spells}>{t("viewAllClasses")}</ButtonLink>}
        className="my-12"
      />
    );
  }

  return (
    <>
      <PageHeader
        back={{ href: ROUTES.pf.spells, label: t("title") }}
        title={spellClass ? t("classTitle", { name: spellClass.name }) : <Skeleton className="h-10 w-72" />}
        description={t("classDescription")}
      />

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t("filterPlaceholder")}
          aria-label={t("filterLabel")}
          className="w-full lg:max-w-sm"
        />
        <div role="group" aria-label={t("filterByLevel")} className="flex flex-wrap gap-1.5">
          {(["all", ...LEVELS] as const).map((l) => {
            const active = level === l;
            const disabled = l !== "all" && !availableLevels.has(l);
            return (
              <button
                key={l}
                type="button"
                aria-pressed={active}
                disabled={disabled}
                onClick={() => setLevel(l)}
                className={cn(
                  "tabular h-9 min-w-9 rounded-full border px-3 text-sm font-semibold transition-colors disabled:opacity-35",
                  active ? "border-moss-600 bg-moss-600 text-vellum" : "border-line-strong bg-paper text-ink-soft hover:border-moss-400"
                )}
              >
                {l === "all" ? t("allLevels") : l}
              </button>
            );
          })}
        </div>
      </div>

      {spells.loading || classes.loading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      ) : spells.error ? (
        <ErrorState message={spells.error} onRetry={spells.reload} />
      ) : byLevel.length === 0 ? (
        <EmptyState
          icon="search"
          title={(spells.data ?? []).length === 0 ? t("classEmpty") : t("noFilterMatch")}
        />
      ) : (
        <div className="flex flex-col gap-8">
          {byLevel.map(([lvl, list]) => (
            <section key={lvl} aria-labelledby={`nivel-${lvl}`}>
              <h2 id={`nivel-${lvl}`} className="mb-3 flex items-baseline gap-3 text-2xl font-semibold">
                {lvl === 0 ? t("levelZero") : t("levelN", { level: lvl })}
                <span className="tabular text-base font-normal text-ink-faint">{list.length}</span>
              </h2>
              <SpellList spells={list} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
