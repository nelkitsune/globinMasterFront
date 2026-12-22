"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { searchCodex } from "@/api/codexApi";
import { Button, IconButton, SearchInput, Spinner } from "@/components/ui";
import type { NamedRef } from "@/types/craftingCampaign";

/**
 * Lista de dotes o conjuros del perfil del fabricante: los elegidos como etiquetas y un buscador del Codex
 * (PF1) para agregar más.
 */
export function RefListPicker({ kind, label, value, onChange }: {
  kind: "feats" | "spells";
  label: string;
  value: NamedRef[];
  onChange: (next: NamedRef[]) => void;
}) {
  const t = useTranslations("crafting.campaign.profile");
  const id = useId();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<NamedRef[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) {
      setFound([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      searchCodex(kind, { q: text, edition: "PF1E", size: "8" })
        .then((page) => !cancelled && setFound(page.items.map((x) => ({ id: x.id, name: x.name }))))
        .catch(() => !cancelled && setFound([]))
        .finally(() => !cancelled && setLoading(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, kind]);

  const chosen = new Set(value.map((v) => v.id));
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold">{label}</legend>
      {value.length ? (
        <ul className="flex flex-wrap gap-2" aria-label={label}>
          {value.map((v) => (
            <li key={v.id} className="flex items-center gap-1 rounded-full border border-line bg-vellum py-0.5 pl-3 pr-1 text-sm">
              {v.name}
              <IconButton icon="x" label={t("remove", { name: v.name })} size="sm" onClick={() => onChange(value.filter((x) => x.id !== v.id))} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-faint">{t("none")}</p>
      )}
      <label htmlFor={id} className="sr-only">{t("search", { what: label })}</label>
      <SearchInput id={id} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search", { what: label })} />
      {loading ? <Spinner /> : null}
      {found.length ? (
        <div role="group" aria-label={t("results")} className="flex flex-wrap gap-2">
          {found.filter((f) => !chosen.has(f.id)).map((f) => (
            <Button key={f.id} size="sm" variant="secondary" icon="plus" onClick={() => onChange([...value, f])}>
              {f.name}
            </Button>
          ))}
        </div>
      ) : null}
    </fieldset>
  );
}
