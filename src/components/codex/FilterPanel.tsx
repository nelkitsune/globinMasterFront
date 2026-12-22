"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Checkbox, Modal } from "@/components/ui";
import { useFeatTypeLabel } from "@/components/feats/featDisplay";
import {
  COMPONENTS,
  PREREQ_KINDS,
  URL,
  activeFilterCount,
  urlKeysOf,
  type CodexState,
  type FilterDef,
} from "@/lib/codex/filters";
import type { CodexFacets } from "@/types/codex";
import {
  CategoryTreeFilter,
  ComponentsFilter,
  FilterSection,
  ModeToggle,
  MultiSelectFilter,
  RangeFilter,
  ToggleFilter,
  type Option,
} from "./FilterControls";
import { useCodexValueLabel } from "./typeDisplay";

/** Opciones de cada filtro de selección, armadas desde las facetas (para el panel y para los chips). */
export function useFilterOptions(defs: FilterDef[], facets: CodexFacets | undefined): Map<string, Option[]> {
  const t = useTranslations("codex");
  const tp = useTranslations("prereqs");
  const featType = useFeatTypeLabel();
  const valueLabel = useCodexValueLabel();
  return useMemo(() => {
    const out = new Map<string, Option[]>();
    if (!facets) return out;
    for (const def of defs) {
      if (def.kind === "books") {
        out.set(def.key, facets.books.map((b) => ({ value: b.code, label: b.title, count: b.count })));
      } else if (def.kind === "tree") {
        out.set(def.key, facets.categories.map((c) => ({ value: c.code, label: c.name ?? c.code, count: c.count })));
      } else if (def.kind === "components") {
        out.set(def.key, COMPONENTS.map((c) => ({ value: c, label: t(`components.${c}`) })));
      } else if (def.kind === "multi") {
        const named = (list: { code: string; name: string | null; count: number }[]) =>
          list.map((x) => ({ value: x.code, label: x.name ?? x.code, count: x.count }));
        switch (def.facet) {
          case "classes":
            out.set(def.key, named(facets.classes));
            break;
          case "schools":
            out.set(def.key, named(facets.schools));
            break;
          case "descriptors":
            out.set(def.key, named(facets.descriptors));
            break;
          case "subschools":
            out.set(
              def.key,
              facets.schools.flatMap((s) =>
                s.subschools.map((x) => ({ value: x.code, label: x.name ?? x.code, count: x.count, group: s.name ?? s.code }))
              )
            );
            break;
          case "lists":
            out.set(
              def.key,
              facets.lists.map((l) => ({
                value: `${l.kind}:${l.code}`,
                label: l.name ?? l.code,
                count: l.count,
                group: t.has(`listKinds.${l.kind}`) ? t(`listKinds.${l.kind}`) : l.kind,
              }))
            );
            break;
          case "tipos":
            out.set(def.key, facets.tipos.map((x) => ({ value: x.code, label: featType(x.code), count: x.count })));
            break;
          case "prereqKinds":
            out.set(def.key, PREREQ_KINDS.map((k) => ({ value: k, label: tp.has(`kinds.${k}`) ? tp(`kinds.${k}`) : k })));
            break;
          case "group":
            out.set(
              def.key,
              (facets.groups?.[def.api] ?? []).map((x) => ({ value: x.code, label: x.name ?? valueLabel(def.api, x.code), count: x.count }))
            );
            break;
        }
      }
    }
    return out;
  }, [defs, facets, t, tp, featType, valueLabel]);
}

type PanelProps = {
  defs: FilterDef[];
  facets: CodexFacets | undefined;
  options: Map<string, Option[]>;
  state: CodexState;
  set: (key: string, values: string[]) => void;
  setMany: (changes: Record<string, string[]>) => void;
};

/** Los controles de todos los filtros de la edición y el tipo, en el orden del registro. */
function FilterControlsList({ defs, facets, options, state, set, setMany }: PanelProps) {
  const t = useTranslations("codex");
  const v = (key: string) => state[key] ?? [];
  return (
    <div>
      {defs.map((def) => {
        const active = urlKeysOf(def).reduce((n, k) => n + (k === URL.booksMode || k.endsWith("modo") ? 0 : v(k).length), 0);
        const title = t(`f.${def.key}`);
        switch (def.kind) {
          case "books":
            return (
              <FilterSection key={def.key} title={title} active={active} defaultOpen>
                <ModeToggle value={v(URL.booksMode)[0] === "todos" ? "ALL" : "ANY"} onChange={(m) => set(URL.booksMode, m === "ALL" ? ["todos"] : [])} />
                <MultiSelectFilter name={title} options={options.get(def.key) ?? []} selected={v(URL.books)} onChange={(vals) => set(URL.books, vals)} />
                {facets && facets.withoutSource > 0 ? (
                  <Checkbox
                    className="mt-2"
                    checked={v(URL.noSource)[0] === "si"}
                    onChange={(e) => set(URL.noSource, e.target.checked ? ["si"] : [])}
                    label={<>{t("f.noSource")} <span className="font-normal text-ink-faint">({facets.withoutSource})</span></>}
                  />
                ) : null}
              </FilterSection>
            );
          case "multi": {
            const opts = options.get(def.key) ?? [];
            if (facets && opts.length === 0) return null; // faceta vacía: el filtro no aplica a esta edición
            return (
              <FilterSection key={def.key} title={title} active={active}>
                {def.modeUrl ? (
                  <ModeToggle value={v(def.modeUrl)[0] === "todos" ? "ALL" : "ANY"} onChange={(m) => set(def.modeUrl!, m === "ALL" ? ["todos"] : [])} />
                ) : null}
                <MultiSelectFilter name={title} options={opts} selected={v(def.url)} onChange={(vals) => set(def.url, vals)} />
              </FilterSection>
            );
          }
          case "range":
            return (
              <FilterSection key={def.key} title={title} active={v(def.url[0]).length || v(def.url[1]).length ? 1 : 0}>
                <RangeFilter
                  bounds={def.bounds}
                  min={v(def.url[0])[0]}
                  max={v(def.url[1])[0]}
                  format={def.key === "bonus" ? (n) => `+${n}` : undefined}
                  onChange={(min, max) => setMany({ [def.url[0]]: min ? [min] : [], [def.url[1]]: max ? [max] : [] })}
                />
              </FilterSection>
            );
          case "bool":
            return (
              <FilterSection key={def.key} title={title} active={v(def.url).length}>
                <ToggleFilter value={v(def.url)[0]} onChange={(val) => set(def.url, val ? [val] : [])} />
              </FilterSection>
            );
          case "components":
            return (
              <FilterSection key={def.key} title={title} active={active}>
                <ComponentsFilter
                  components={COMPONENTS}
                  required={v(URL.components)}
                  excluded={v(URL.componentsExclude)}
                  onChange={(req, exc) => setMany({ [URL.components]: req, [URL.componentsExclude]: exc })}
                />
              </FilterSection>
            );
          case "tree":
            return (
              <FilterSection key={def.key} title={title} active={active} defaultOpen>
                <CategoryTreeFilter
                  categories={(facets?.categories ?? []).map((c) => ({ ...c, name: c.name ?? c.code }))}
                  selected={v(URL.categories)}
                  onChange={(vals) => set(URL.categories, vals)}
                />
              </FilterSection>
            );
        }
      })}
    </div>
  );
}

/**
 * Panel de filtros: columna lateral en escritorio; en el celular, un botón "Filtros (n)" que abre un
 * modal con los mismos controles. Los cambios se aplican al instante en los dos casos.
 */
export function FilterPanel(props: PanelProps & { total?: number }) {
  const t = useTranslations("codex");
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(props.state, props.defs);
  return (
    <>
      <aside aria-label={t("filters")} className="hidden lg:block">
        <h2 className="mb-1 text-lg font-semibold">{t("filters")}</h2>
        <FilterControlsList {...props} />
      </aside>
      <div className="lg:hidden">
        <Button variant="secondary" icon="menu" onClick={() => setOpen(true)} aria-haspopup="dialog">
          {count > 0 ? t("filtersCount", { count }) : t("filters")}
        </Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title={t("filters")}
          size="md"
          footer={
            <Button onClick={() => setOpen(false)}>
              {props.total !== undefined ? `${t("showResults")} (${props.total})` : t("showResults")}
            </Button>
          }
        >
          <FilterControlsList {...props} />
        </Modal>
      </div>
    </>
  );
}
