"use client";

import { useId, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Checkbox, Input, Select } from "@/components/ui";
import { cn } from "@/lib/cn";

export type Option = { value: string; label: string; count?: number; group?: string };

/** Bloque plegable de un filtro. Abierto si tiene algo elegido. */
export function FilterSection({
  title,
  active,
  children,
  defaultOpen,
}: {
  title: string;
  active: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen || active > 0} className="group border-b border-line py-3 last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold text-ink">
        <span>
          {title}
          {active > 0 ? <span className="ml-1.5 rounded-full bg-moss-600 px-1.5 text-xs text-vellum">{active}</span> : null}
        </span>
        <span aria-hidden className="text-ink-faint transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="mt-2.5">{children}</div>
    </details>
  );
}

const VISIBLE = 8;

/**
 * Casillas con cantidad por opción. Con más de 8 opciones suma un buscador interno y "Ver más".
 * Las elegidas se muestran siempre, aunque no coincidan con la búsqueda.
 */
export function MultiSelectFilter({
  name,
  options,
  selected,
  onChange,
}: {
  name: string;
  options: Option[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const t = useTranslations("codex");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const searchId = useId();
  const chosen = useMemo(() => new Set(selected), [selected]);
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return q ? options.filter((o) => chosen.has(o.value) || o.label.toLocaleLowerCase().includes(q)) : options;
  }, [options, query, chosen]);
  if (options.length === 0) return <p className="text-sm italic text-ink-faint">{t("noOptions")}</p>;
  const shown = expanded || query ? filtered : filtered.filter((o, i) => i < VISIBLE || chosen.has(o.value));
  const toggle = (value: string, on: boolean) => onChange(on ? [...selected, value] : selected.filter((v) => v !== value));
  let lastGroup: string | undefined;
  return (
    <div className="flex flex-col gap-1.5">
      {options.length > VISIBLE ? (
        <>
          <label htmlFor={searchId} className="sr-only">{t("filterSearch", { name })}</label>
          <Input
            id={searchId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("filterSearch", { name: name.toLocaleLowerCase() })}
            className="h-8 text-sm"
          />
        </>
      ) : null}
      {shown.map((o) => {
        const heading = o.group && o.group !== lastGroup ? o.group : null;
        lastGroup = o.group;
        return (
          <div key={o.value}>
            {heading ? <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">{heading}</p> : null}
            <Checkbox
              checked={chosen.has(o.value)}
              onChange={(e) => toggle(o.value, e.target.checked)}
              disabled={o.count === 0 && !chosen.has(o.value)}
              label={
                <span className={cn(o.count === 0 && "text-ink-faint")}>
                  {o.label}
                  {o.count !== undefined ? <span className="ml-1 font-normal text-ink-faint">({o.count})</span> : null}
                </span>
              }
            />
          </div>
        );
      })}
      {!query && filtered.length > VISIBLE ? (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="self-start text-sm font-semibold text-moss-700 hover:underline">
          {expanded ? t("showLess") : t("showMore", { count: filtered.length - shown.length })}
        </button>
      ) : null}
    </div>
  );
}

/** Cualquiera / Todos, para los filtros de lista que lo admiten (libros, descriptores, tipos). */
export function ModeToggle({ value, onChange }: { value: "ANY" | "ALL"; onChange: (mode: "ANY" | "ALL") => void }) {
  const t = useTranslations("codex");
  const name = useId();
  return (
    <fieldset className="mb-2 flex gap-3 text-sm">
      <legend className="sr-only">{t("modeLabel")}</legend>
      {(["ANY", "ALL"] as const).map((m) => (
        <label key={m} className="flex cursor-pointer items-center gap-1.5" title={m === "ANY" ? t("modeAnyHint") : t("modeAllHint")}>
          <input type="radio" name={name} checked={value === m} onChange={() => onChange(m)} className="accent-moss-600" />
          {m === "ANY" ? t("any") : t("all")}
        </label>
      ))}
    </fieldset>
  );
}

/** Rango numérico con dos selectores (mínimo y máximo). */
export function RangeFilter({
  bounds,
  min,
  max,
  onChange,
  format = (n) => String(n),
}: {
  bounds: [number, number];
  min?: string;
  max?: string;
  onChange: (min: string | undefined, max: string | undefined) => void;
  format?: (n: number) => string;
}) {
  const t = useTranslations("codex");
  const values = Array.from({ length: bounds[1] - bounds[0] + 1 }, (_, i) => bounds[0] + i);
  const minId = useId();
  const maxId = useId();
  return (
    <div className="grid grid-cols-2 gap-2">
      {[
        { id: minId, label: t("min"), value: min, set: (v?: string) => onChange(v, max) },
        { id: maxId, label: t("max"), value: max, set: (v?: string) => onChange(min, v) },
      ].map((f) => (
        <div key={f.id}>
          <label htmlFor={f.id} className="mb-1 block text-xs text-ink-faint">{f.label}</label>
          <Select id={f.id} value={f.value ?? ""} onChange={(e) => f.set(e.target.value || undefined)} className="h-8 text-sm">
            <option value="">—</option>
            {values.map((n) => (
              <option key={n} value={n}>{format(n)}</option>
            ))}
          </Select>
        </div>
      ))}
    </div>
  );
}

/** Sí / No / Indistinto. */
export function ToggleFilter({ value, onChange }: { value?: string; onChange: (value: string | undefined) => void }) {
  const t = useTranslations("codex");
  const name = useId();
  const options: [string | undefined, string][] = [[undefined, t("indifferent")], ["si", t("yes")], ["no", t("no")]];
  return (
    <div role="radiogroup" className="flex gap-3 text-sm">
      {options.map(([v, label]) => (
        <label key={label} className="flex cursor-pointer items-center gap-1.5">
          <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} className="accent-moss-600" />
          {label}
        </label>
      ))}
    </div>
  );
}

/** Componentes: cada uno puede exigirse ("Con") o excluirse ("Sin"). */
export function ComponentsFilter({
  components,
  required,
  excluded,
  onChange,
}: {
  components: readonly string[];
  required: string[];
  excluded: string[];
  onChange: (required: string[], excluded: string[]) => void;
}) {
  const t = useTranslations("codex");
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-xs text-ink-faint">
          <th className="text-left font-normal"><span className="sr-only">{t("f.components")}</span></th>
          <th className="w-12 font-normal">{t("f.componentsRequired")}</th>
          <th className="w-12 font-normal">{t("f.componentsExcluded")}</th>
        </tr>
      </thead>
      <tbody>
        {components.map((c) => {
          const label = t(`components.${c}`);
          return (
            <tr key={c}>
              <td className="py-0.5">{label}</td>
              <td className="text-center">
                <input
                  type="checkbox"
                  aria-label={`${t("f.componentsRequired")} ${label}`}
                  checked={required.includes(c)}
                  onChange={(e) =>
                    onChange(e.target.checked ? [...required, c] : required.filter((x) => x !== c), excluded.filter((x) => x !== c))
                  }
                  className="accent-moss-600"
                />
              </td>
              <td className="text-center">
                <input
                  type="checkbox"
                  aria-label={`${t("f.componentsExcluded")} ${label}`}
                  checked={excluded.includes(c)}
                  onChange={(e) =>
                    onChange(required.filter((x) => x !== c), e.target.checked ? [...excluded, c] : excluded.filter((x) => x !== c))
                  }
                  className="accent-moss-600"
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/**
 * Árbol de categorías (dos niveles). Elegir una categoría incluye sus subcategorías (el backend la
 * expande); las hijas se pueden elegir sueltas. Una categoría sin reglas no se ofrece (las páginas de
 * habilidades pasaron a ser habilidades, V76), salvo que ya esté elegida, para poder quitarla.
 */
export function CategoryTreeFilter({
  categories,
  selected,
  onChange,
}: {
  categories: { code: string; name: string; parent: string | null; count: number }[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const t = useTranslations("codex");
  const shown = categories.filter((c) => c.count > 0 || selected.includes(c.code));
  if (shown.length === 0) return <p className="text-sm italic text-ink-faint">{t("noOptions")}</p>;
  const roots = shown.filter((c) => !c.parent);
  const toggle = (code: string, on: boolean) => onChange(on ? [...selected, code] : selected.filter((v) => v !== code));
  return (
    <ul className="flex flex-col gap-1.5">
      {roots.map((r) => {
        const children = shown.filter((c) => c.parent === r.code);
        const parentOn = selected.includes(r.code);
        return (
          <li key={r.code}>
            <Checkbox
              checked={parentOn}
              onChange={(e) => toggle(r.code, e.target.checked)}
              label={<>{r.name} <span className="font-normal text-ink-faint">({r.count})</span></>}
            />
            {children.length > 0 ? (
              <ul className="ml-6 mt-1 flex flex-col gap-1">
                {children.map((c) => (
                  <li key={c.code}>
                    <Checkbox
                      checked={parentOn || selected.includes(c.code)}
                      disabled={parentOn}
                      onChange={(e) => toggle(c.code, e.target.checked)}
                      label={<>{c.name} <span className="font-normal text-ink-faint">({c.count})</span></>}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
