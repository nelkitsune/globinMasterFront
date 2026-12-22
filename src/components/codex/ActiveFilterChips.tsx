"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { URL, type CodexState, type FilterDef, type InvalidValue } from "@/lib/codex/filters";
import type { Option } from "./FilterControls";

type Chip = { id: string; label: string; remove: () => void; invalid?: boolean };

/** Un chip por valor elegido (se quita con un clic), los inválidos marcados aparte y "Limpiar todo". */
export function ActiveFilterChips({
  defs,
  state,
  options,
  invalid,
  set,
  setMany,
  onClearAll,
}: {
  defs: FilterDef[];
  state: CodexState;
  options: Map<string, Option[]>;
  invalid: InvalidValue[];
  set: (key: string, values: string[]) => void;
  setMany: (changes: Record<string, string[]>) => void;
  onClearAll: () => void;
}) {
  const t = useTranslations("codex");
  const bad = new Set(invalid.map((i) => `${i.key}=${i.value}`));
  const chips: Chip[] = [];
  const values = (key: string) => state[key] ?? [];
  const labelOf = (defKey: string, value: string) => options.get(defKey)?.find((o) => o.value === value)?.label ?? value;
  const listChips = (defKey: string, key: string, prefix: string) => {
    for (const value of values(key)) {
      if (bad.has(`${key}=${value}`)) continue;
      chips.push({
        id: `${key}=${value}`,
        label: `${prefix}: ${labelOf(defKey, value)}`,
        remove: () => set(key, values(key).filter((v) => v !== value)),
      });
    }
  };

  const q = values(URL.q)[0];
  if (q) chips.push({ id: "q", label: `${t("f.q")}: “${q}”`, remove: () => set(URL.q, []) });
  for (const def of defs) {
    const title = t(`f.${def.key}`);
    switch (def.kind) {
      case "books":
        listChips(def.key, URL.books, title);
        if (values(URL.books).length > 1 && values(URL.booksMode)[0] === "todos") {
          chips.push({ id: "booksMode", label: `${title}: ${t("all")}`, remove: () => set(URL.booksMode, []) });
        }
        if (values(URL.noSource)[0] === "si") chips.push({ id: "noSource", label: t("f.noSource"), remove: () => set(URL.noSource, []) });
        break;
      case "multi":
        listChips(def.key, def.url, title);
        break;
      case "tree":
        listChips(def.key, URL.categories, title);
        break;
      case "components":
        for (const c of values(URL.components)) {
          if (!bad.has(`${URL.components}=${c}`)) {
            chips.push({ id: `c+${c}`, label: `${t("f.componentsRequired")} ${t(`components.${c}`)}`, remove: () => set(URL.components, values(URL.components).filter((v) => v !== c)) });
          }
        }
        for (const c of values(URL.componentsExclude)) {
          if (!bad.has(`${URL.componentsExclude}=${c}`)) {
            chips.push({ id: `c-${c}`, label: `${t("f.componentsExcluded")} ${t(`components.${c}`)}`, remove: () => set(URL.componentsExclude, values(URL.componentsExclude).filter((v) => v !== c)) });
          }
        }
        break;
      case "range": {
        const [min, max] = [values(def.url[0])[0], values(def.url[1])[0]].map((v) => (v && !bad.has(`${def.url[0]}=${v}`) && !bad.has(`${def.url[1]}=${v}`) ? v : undefined));
        if (min || max) {
          const fmt = (n?: string) => (n ? (def.key === "bonus" ? `+${n}` : n) : "…");
          chips.push({
            id: def.key,
            label: `${title}: ${min === max ? fmt(min) : `${fmt(min)}–${fmt(max)}`}`,
            remove: () => setMany({ [def.url[0]]: [], [def.url[1]]: [] }),
          });
        }
        break;
      }
      case "bool": {
        const v = values(def.url)[0];
        if (v === "si" || v === "no") chips.push({ id: def.key, label: `${title}: ${v === "si" ? t("yes") : t("no")}`, remove: () => set(def.url, []) });
        break;
      }
    }
  }
  for (const i of invalid) {
    chips.push({
      id: `bad:${i.key}=${i.value}`,
      label: t("invalidFilter", { value: i.value }),
      invalid: true,
      remove: () => set(i.key, values(i.key).filter((v) => v !== i.value)),
    });
  }
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={t("activeFilters")} role="group">
      {chips.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={c.remove}
          aria-label={t("removeValue", { name: c.label })}
          className={
            c.invalid
              ? "inline-flex items-center gap-1 rounded-full border border-blood/40 bg-blood-soft px-3 py-1 text-sm text-blood-deep hover:border-blood"
              : "inline-flex items-center gap-1 rounded-full border border-moss-200 bg-moss-50 px-3 py-1 text-sm text-moss-800 hover:border-moss-400"
          }
        >
          {c.label}
          <Icon name="x" size={14} />
        </button>
      ))}
      {chips.length > 1 ? (
        <button type="button" onClick={onClearAll} className="text-sm font-semibold text-moss-700 hover:underline">
          {t("clearAll")}
        </button>
      ) : null}
    </div>
  );
}
