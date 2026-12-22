"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { codexItemId, getCodexFacets, searchCodex } from "@/api/codexApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { useCodexQuery } from "@/hooks/useCodexQuery";
import { ButtonLink, EmptyState, ErrorState, Pagination, SearchInput, Select, Skeleton, Tabs } from "@/components/ui";
import { editionBySlug, isTypeKind, type CodexKind } from "@/lib/codex/editions";
import { CLASS_SECTIONS, SORTS, URL, classSection, filtersFor, invalidValues, toApiParams, type ClassSection } from "@/lib/codex/filters";
import { hasSessionHint } from "@/lib/http";
import { ROUTES } from "@/lib/routes";
import type {
  CodexAbility,
  CodexClass,
  CodexFeat,
  CodexItem,
  CodexRace,
  CodexRule,
  CodexSkill,
  CodexSpell,
  CodexTable,
  CodexTemplate,
} from "@/types/codex";
import { ActiveFilterChips } from "./ActiveFilterChips";
import { CodexShell } from "./CodexShell";
import { FilterPanel, useFilterOptions } from "./FilterPanel";
import {
  AbilityResultCard,
  ClassResultCard,
  FeatResultCard,
  ItemResultCard,
  RaceResultCard,
  RuleResultCard,
  SkillResultCard,
  SpellResultCard,
  TableResultCard,
  TemplateResultCard,
} from "./ResultCards";

/** La tarjeta de un resultado según el tipo de la lista. */
function ResultCard({ kind, item, href }: { kind: CodexKind; item: unknown; href: string }) {
  switch (kind) {
    case "spells":
      return <SpellResultCard spell={item as CodexSpell} href={href} />;
    case "feats":
      return <FeatResultCard feat={item as CodexFeat} href={href} />;
    case "rules":
      return <RuleResultCard rule={item as CodexRule} href={href} />;
    case "items":
      return <ItemResultCard item={item as CodexItem} href={href} />;
    case "classes":
      return <ClassResultCard cls={item as CodexClass} href={href} />;
    case "races":
      return <RaceResultCard race={item as CodexRace} href={href} />;
    case "abilities":
      return <AbilityResultCard ability={item as CodexAbility} href={href} />;
    case "templates":
      return <TemplateResultCard template={item as CodexTemplate} href={href} />;
    case "tables":
      return <TableResultCard table={item as CodexTable} href={href} />;
    case "skills":
      return <SkillResultCard skill={item as CodexSkill} href={href} />;
  }
}

/** Introducción del libro básico que se ofrece arriba de la lista (solo en PF1). */
const INTRO_HREF: Partial<Record<CodexKind, string>> = {
  skills: ROUTES.pf.skillsIntro,
  feats: ROUTES.pf.featsIntro,
  items: ROUTES.pf.itemsIntro,
};

const PAGE_SIZE = 24;
/** Por página, según el tipo: las habilidades (28) entran todas en una (el backend acepta hasta 50). */
const pageSizeOf = (kind: CodexKind) => (kind === "skills" ? 50 : PAGE_SIZE);

/**
 * Lista del Codex para una edición y un tipo: búsqueda con debounce, filtros del registro de la
 * edición (opciones desde las facetas), chips, orden y paginación. Todo el estado está en la URL.
 * Con sesión suma el contenido casero propio (marcado "Casero"), así una edición sin contenido oficial
 * igual muestra lo del usuario.
 */
export function CodexListView({ slug, kind }: { slug: string; kind: CodexKind }) {
  const t = useTranslations("codex");
  const locale = useLocale();
  const edition = editionBySlug(slug)!;
  const defs = useMemo(() => filtersFor(edition.code, kind), [edition.code, kind]);
  const { state, set, setMany, replace } = useCodexQuery();
  const pageSize = pageSizeOf(kind);
  const sortId = useId();
  const searchId = useId();

  // Texto: se escribe libre y se aplica 300 ms después de dejar de tipear.
  const urlQ = state[URL.q]?.[0] ?? "";
  const [text, setText] = useState(urlQ);
  const debounced = useDebouncedValue(text.trim(), 300);
  useEffect(() => setText(urlQ), [urlQ]); // "atrás" o un chip quitado cambian la URL
  // Lo que se escribió antes de que la página se hidratara queda en el DOM pero no en el estado.
  useEffect(() => {
    const typed = (document.getElementById(searchId) as HTMLInputElement | null)?.value ?? "";
    if (typed && typed !== urlQ) setText(typed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (debounced !== urlQ.trim()) set(URL.q, debounced ? [debounced] : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const facets = useAsync(() => getCodexFacets(edition.code, kind, locale), [edition.code, kind]);
  const options = useFilterOptions(defs, facets.data);
  const invalid = useMemo(() => (facets.data ? invalidValues(state, defs, facets.data) : []), [state, defs, facets.data]);
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => setLoggedIn(hasSessionHint()), []);
  const section = kind === "classes" ? classSection(state) : null;
  const params = useMemo(() => {
    const p = toApiParams(state, defs, edition.code, invalid, pageSize);
    if (section) p.classType = [...CLASS_SECTIONS.find((s) => s.id === section)!.types];
    // Los tipos de PF1 completo no tienen contenido casero.
    if (loggedIn && !isTypeKind(kind)) p.origin = "ALL";
    return p;
  }, [state, defs, edition.code, invalid, loggedIn, kind, section, pageSize]);
  const key = JSON.stringify(params);
  // Se espera a las facetas para no mandar valores de una URL vieja (el backend respondería 400).
  const ready = facets.data !== undefined || facets.error !== null;
  const results = useAsync(() => searchCodex(kind, params), [key, kind], { enabled: ready });

  const page = Number(params.page ?? 0);
  const total = results.data?.total ?? 0;
  const sort = state[URL.sort]?.[0] ?? "name";
  const noOfficialContent = facets.data?.total === 0;

  // Limpiar los filtros no cambia de sección.
  const clearAll = () => replace(section && section !== "personaje" ? { [URL.section]: [section] } : {});
  const typeCounts = new Map((facets.data?.groups?.classType ?? []).map((c) => [c.code, c.count]));
  const sectionTabs = section
    ? CLASS_SECTIONS.map((s) => ({ id: s.id, label: t(`sections.${s.id}`), count: s.types.reduce((n, ty) => n + (typeCounts.get(ty) ?? 0), 0) }))
        .filter((s) => s.count > 0 || s.id === section)
    : [];

  return (
    <CodexShell slug={slug} kind={kind}>
      <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
        <FilterPanel defs={defs} facets={facets.data} options={options} state={state} set={set} setMany={setMany} total={results.data?.total} />

        <section aria-labelledby="resultados" className="min-w-0">
          <h2 id="resultados" className="sr-only">{t(`kinds.${kind}`)}</h2>
          {section && facets.data ? (
            <Tabs<ClassSection>
              className="mb-4"
              label={t("sections.label")}
              items={sectionTabs}
              value={section}
              onChange={(id) => set(URL.section, id === "personaje" ? [] : [id])}
            />
          ) : null}
          {INTRO_HREF[kind] && edition.code === "PF1E" ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-line bg-moss-50 px-4 py-3">
              <p className="text-sm text-ink-soft">{t(`${kind}Intro.teaser`)}</p>
              <ButtonLink href={INTRO_HREF[kind]!} variant="secondary" size="sm">
                {t(`${kind}Intro.link`)}
              </ButtonLink>
            </div>
          ) : null}
          <div className="flex flex-wrap items-end gap-3">
            <SearchInput
              id={searchId}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={kind === "rules" ? t("searchPlaceholderRules") : t("searchPlaceholder")}
              aria-label={t("searchLabel")}
              className="min-w-[14rem] flex-1"
            />
            <div className="flex items-center gap-2">
              <label htmlFor={sortId} className="text-sm text-ink-soft">{t("sort.label")}</label>
              <Select id={sortId} value={sort} onChange={(e) => set(URL.sort, e.target.value === "name" ? [] : [e.target.value])} className="h-10 w-auto">
                {SORTS[kind].map((s) => (
                  <option key={s} value={s}>{t(`sort.${s}`)}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-3">
            <ActiveFilterChips defs={defs} state={state} options={options} invalid={invalid} set={set} setMany={setMany} onClearAll={clearAll} />
          </div>

          {facets.error && !facets.data ? <ErrorState message={facets.error} onRetry={facets.reload} className="mt-6" /> : null}

          <div
            className="mt-4"
            {...(section && facets.data ? { role: "tabpanel", id: `panel-${section}`, "aria-labelledby": `tab-${section}` } : {})}
          >
            {!ready || results.loading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20" />)}
              </div>
            ) : results.error ? (
              <ErrorState message={results.error} onRetry={results.reload} />
            ) : total === 0 ? (
              noOfficialContent && Object.keys(state).length === 0 ? (
                <EmptyState
                  icon="book"
                  title={t("noContent.title", { edition: t(`editions.${edition.code}`) })}
                  description={t("noContent.text")}
                  action={<ButtonLink href={ROUTES.library.homebrew} variant="secondary">{t("noContent.homebrew")}</ButtonLink>}
                />
              ) : (
                <EmptyState icon="search" title={t("empty.title")} description={t("empty.hint")} />
              )
            ) : (
              <>
                <p className="mb-3 text-sm text-ink-faint" role="status">
                  {t(`count.${kind}`, { count: total })}
                  {total > pageSize
                    ? ` · ${t("showing", { from: page * pageSize + 1, to: Math.min(total, (page + 1) * pageSize), total })}`
                    : ""}
                </p>
                <ul className="flex flex-col gap-2">
                  {results.data!.items.map((item) => {
                    const id = codexItemId(item);
                    return (
                      <li key={id}>
                        <ResultCard kind={kind} item={item} href={ROUTES.codex.item(slug, kind, id)} />
                      </li>
                    );
                  })}
                </ul>
                <Pagination
                  className="mt-6"
                  page={page}
                  totalPages={Math.ceil(total / pageSize)}
                  onChange={(p) => set(URL.page, p > 0 ? [String(p + 1)] : [])}
                />
              </>
            )}
          </div>
        </section>
      </div>
    </CodexShell>
  );
}
