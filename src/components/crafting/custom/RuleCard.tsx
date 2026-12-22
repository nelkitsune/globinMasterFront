"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Badge, Button, Field, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { RulesetRule } from "@/types/craftingRulesets";
import { ParamsEditor, type JsonObject } from "./ParamsEditor";

export type RuleAction =
  | { type: "replace"; code: string; params: Record<string, unknown>; note: string | null }
  | { type: "disable"; code: string; note: string | null }
  | { type: "revert"; code: string }
  | { type: "editAdded"; code: string; params: Record<string, unknown>; name: string; summary: string | null };

const TONE = { OFFICIAL: "neutral", REPLACED: "brass", DISABLED: "blood", ADDED: "moss" } as const;

/**
 * Una regla del conjunto: estado (oficial, cambiada, quitada o agregada), fuente con página y, para el dueño, cambiar
 * sus valores, quitarla o volver a la oficial. Una regla quitada queda marcada siempre.
 */
export function RuleCard({ rule, canEdit, busy, onAction }: {
  rule: RulesetRule;
  canEdit: boolean;
  busy: boolean;
  onAction: (a: RuleAction) => Promise<boolean>;
}) {
  const t = useTranslations("crafting.custom.rule");
  const [editing, setEditing] = useState(false);
  const [params, setParams] = useState<Record<string, unknown>>({});
  const [note, setNote] = useState("");
  const disabled = rule.state === "DISABLED";
  const added = rule.state === "ADDED";
  const headingId = `rule-${rule.code}`;

  const startEdit = () => {
    setParams(structuredClone(rule.params ?? rule.officialParams ?? {}));
    setNote(rule.note ?? "");
    setEditing(true);
  };

  const save = async () => {
    const ok = await onAction(added
      ? { type: "editAdded", code: rule.code, params, name: rule.name, summary: rule.summary }
      : { type: "replace", code: rule.code, params, note: note.trim() || null });
    if (ok) setEditing(false);
  };

  const pages = rule.sources.map((s) => (s.pages ? t("source", { book: s.bookTitle, pages: s.pages }) : s.bookTitle));

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        "flex flex-col gap-2 rounded-[var(--radius-card)] border p-4",
        disabled ? "border-blood/40 bg-blood-soft/40" : rule.state === "OFFICIAL" ? "border-line bg-paper" : "border-brass/40 bg-paper",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 id={headingId} className={cn("font-semibold", disabled && "line-through decoration-2")}>{rule.name}</h3>
        <span className="font-mono text-xs text-ink-faint">{rule.code}</span>
        <Badge tone={TONE[rule.state]}>{t(`state.${rule.state}`)}</Badge>
      </div>
      {disabled ? <p className="text-sm font-semibold text-blood-deep">{t("disabledNotice")}</p> : null}
      {rule.summary ? <p className="text-sm text-ink-soft">{rule.summary}</p> : null}
      {pages.length ? <p className="text-xs text-ink-faint">{pages.join(" · ")}</p> : null}
      {rule.note && !added ? <p className="text-sm"><span className="font-semibold">{t("noteLabel")}</span> {rule.note}</p> : null}
      {rule.officialChanged ? <Alert tone="warning">{t("officialChanged")}</Alert> : null}

      {editing ? (
        <div className="mt-2 flex flex-col gap-3 border-t border-line pt-3">
          <ParamsEditor
            value={params as JsonObject}
            official={(rule.officialParams as JsonObject | null) ?? null}
            onChange={(v) => setParams(v)}
          />
          {!added ? (
            <Field label={t("note")} hint={t("noteHint")}>
              {(f) => <Textarea id={f.id} aria-describedby={f.describedBy} rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />}
            </Field>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon="check" loading={busy} onClick={save}>{t("save")}</Button>
            <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>{t("cancel")}</Button>
          </div>
        </div>
      ) : canEdit ? (
        <div className="flex flex-wrap gap-2">
          {rule.editable && !disabled ? (
            <Button size="sm" variant="secondary" icon="edit" onClick={startEdit}>{t(added ? "editAdded" : "change")}</Button>
          ) : null}
          {!disabled && !added ? (
            <Button size="sm" variant="ghost" icon="eyeOff" disabled={busy} onClick={() => onAction({ type: "disable", code: rule.code, note: null })}>
              {t("disable")}
            </Button>
          ) : null}
          {rule.state !== "OFFICIAL" ? (
            <Button size="sm" variant="ghost" icon={added ? "trash" : "undo"} disabled={busy} onClick={() => onAction({ type: "revert", code: rule.code })}>
              {t(added ? "remove" : "revert")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
