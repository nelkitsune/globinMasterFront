"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Checkbox, Input, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = Record<string, Json>;

/** Las claves en pc (piezas de cobre) muestran también el equivalente en po. */
const isCopper = (key: string) => key === "cp" || /Cp$/.test(key);

const poText = (cp: number) => {
  const po = cp / 100;
  return Number.isInteger(po) ? String(po) : po.toLocaleString("es-AR", { maximumFractionDigits: 2 });
};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const same = (a: Json | undefined, b: Json | undefined) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Editor de los valores de una regla: dibuja el JSON de la regla como formulario (números, sí/no, textos, listas y
 * filas de tablas), con el valor oficial al lado de cada número que cambió. El servidor valida con las mismas reglas
 * que el importador; acá solo se arma el valor. «Editar como JSON» deja escribirlo entero.
 */
export function ParamsEditor({ value, official, onChange }: {
  value: Record<string, Json>;
  /** Los valores de la regla oficial (null en una regla agregada). */
  official: Record<string, Json> | null;
  onChange: (v: Record<string, Json>) => void;
}) {
  const t = useTranslations("crafting.custom.editor");
  const [raw, setRaw] = useState<string | null>(null);
  const [rawError, setRawError] = useState<string | null>(null);
  const rawId = useId();

  if (raw !== null) {
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={rawId} className="text-sm font-semibold">{t("json")}</label>
        <Textarea
          id={rawId}
          rows={12}
          className="font-mono text-xs"
          value={raw}
          invalid={Boolean(rawError)}
          aria-describedby={rawError ? `${rawId}-err` : undefined}
          onChange={(e) => {
            setRaw(e.target.value);
            try {
              const parsed = JSON.parse(e.target.value) as Json;
              if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("object");
              setRawError(null);
              onChange(parsed as Record<string, Json>);
            } catch {
              setRawError(t("jsonInvalid"));
            }
          }}
        />
        {rawError ? <p id={`${rawId}-err`} className="text-sm text-blood">{rawError}</p> : null}
        <div>
          <Button size="sm" variant="secondary" disabled={Boolean(rawError)} onClick={() => setRaw(null)}>{t("form")}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ObjectFields value={value} official={official ?? undefined} onChange={(v) => onChange(v as Record<string, Json>)} depth={0} />
      <div>
        <Button size="sm" variant="ghost" icon="edit" onClick={() => { setRaw(JSON.stringify(value, null, 2)); setRawError(null); }}>
          {t("editJson")}
        </Button>
      </div>
    </div>
  );
}

function useKeyLabel() {
  const t = useTranslations("crafting.custom.keys");
  return (key: string) => (t.has(key) ? t(key) : key);
}

function ObjectFields({ value, official, onChange, depth }: {
  value: { [key: string]: Json };
  official: Json | undefined;
  onChange: (v: Json) => void;
  depth: number;
}) {
  const label = useKeyLabel();
  const off = official && typeof official === "object" && !Array.isArray(official) ? official : undefined;
  const keys = Object.keys(value);
  if (!keys.length) return null;
  return (
    <div className={cn("flex flex-col gap-3", depth > 0 && "border-l-2 border-line pl-3")}>
      {keys.map((k) => (
        <ValueField
          key={k}
          name={label(k)}
          fieldKey={k}
          value={value[k]}
          official={off?.[k]}
          depth={depth}
          onChange={(v) => onChange({ ...value, [k]: v })}
        />
      ))}
    </div>
  );
}

function ValueField({ name, fieldKey, value, official, onChange, depth }: {
  name: string;
  fieldKey: string;
  value: Json;
  official: Json | undefined;
  onChange: (v: Json) => void;
  depth: number;
}) {
  const t = useTranslations("crafting.custom.editor");
  const id = useId();
  const changed = official !== undefined && !same(value, official);

  if (typeof value === "boolean") {
    return (
      <Checkbox
        label={name}
        description={changed ? t("official", { value: official ? t("yes") : t("no") }) : undefined}
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
    );
  }
  if (typeof value === "number" || typeof value === "string" || value === null) {
    const numeric = typeof value === "number" || (typeof official === "number");
    const hint = [
      changed && official !== null && typeof official !== "object" ? t("official", { value: String(official) }) : null,
      numeric && isCopper(fieldKey) && typeof value === "number" ? t("inGold", { po: poText(value) }) : null,
    ].filter(Boolean).join(" · ");
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-semibold">
          {name}
          {changed ? <span className="ml-2 text-xs font-normal text-brass-deep">{t("changed")}</span> : null}
        </label>
        <Input
          id={id}
          className="max-w-xs"
          inputMode={numeric ? "decimal" : undefined}
          value={value === null ? "" : String(value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e) => {
            const raw = e.target.value;
            if (numeric) {
              const n = Number(raw.replace(",", "."));
              onChange(raw.trim() !== "" && Number.isFinite(n) ? n : raw);
            } else {
              onChange(raw);
            }
          }}
        />
        {hint ? <p id={`${id}-hint`} className="text-xs text-ink-faint">{hint}</p> : null}
      </div>
    );
  }
  if (Array.isArray(value)) {
    const offArr = Array.isArray(official) ? official : undefined;
    const objects = value.some((x) => x !== null && typeof x === "object");
    const template = value.length ? value[value.length - 1] : offArr?.[0];
    return (
      <fieldset className="flex flex-col gap-2 rounded-[var(--radius-control)] border border-line p-3">
        <legend className="px-1 text-sm font-semibold">
          {name}
          {changed ? <span className="ml-2 text-xs font-normal text-brass-deep">{t("changed")}</span> : null}
        </legend>
        {value.map((item, i) => (
          <div key={i} className={cn("flex gap-2", objects ? "flex-col rounded border border-line/70 p-2" : "items-end")}>
            <div className="min-w-0 flex-1">
              <ValueField
                name={objects ? t("row", { n: i + 1 }) : `${name} ${i + 1}`}
                fieldKey={fieldKey}
                value={item}
                official={offArr?.[i]}
                depth={depth + 1}
                onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))}
              />
            </div>
            <div>
              <Button size="sm" variant="ghost" icon="trash" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                {t("removeRow", { n: i + 1 })}
              </Button>
            </div>
          </div>
        ))}
        {template !== undefined ? (
          <div>
            <Button size="sm" variant="secondary" icon="plus" onClick={() => onChange([...value, clone(template)])}>
              {t("addRow")}
            </Button>
          </div>
        ) : null}
      </fieldset>
    );
  }
  // Objeto anidado.
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">{name}</legend>
      <ObjectFields value={value} official={official} onChange={onChange} depth={depth + 1} />
    </fieldset>
  );
}
