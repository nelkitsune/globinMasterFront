"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  getFeatTranslations,
  getFeats,
  getRawFeat,
  saveFeat,
  type ApiPrereqGroup,
  type Feat,
  type FeatText,
  type FeatType,
  type PrereqKind,
} from "@/api/featsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { LOCALES, type AppLocale } from "@/i18n/config";
import type { Translations } from "@/types/content";
import { Alert, Button, Field, IconButton, Input, LoadingState, Modal, Select, Textarea } from "@/components/ui";
import { LanguageTabs } from "@/components/content/LanguageTabs";
import { FEAT_TYPES, useFeatTypeLabel } from "./featDisplay";

const PREREQ_KINDS: PrereqKind[] = [
  "FEAT", "ABILITY_SCORE", "BAB", "CHAR_LEVEL", "CLASS_LEVEL", "CASTER_LEVEL", "SKILL_RANKS",
  "CAN_CAST", "KNOWN_SPELL", "RACE", "CLASS", "ALIGNMENT", "SIZE", "DEITY", "TAG",
];

const ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"] as const;

const NEEDS_VALUE: PrereqKind[] = ["ABILITY_SCORE", "BAB", "CHAR_LEVEL", "CLASS_LEVEL", "CASTER_LEVEL", "SKILL_RANKS", "CAN_CAST"];
const NEEDS_TARGET: PrereqKind[] = ["ABILITY_SCORE", "CLASS_LEVEL", "SKILL_RANKS", "KNOWN_SPELL", "RACE", "CLASS", "ALIGNMENT", "SIZE", "DEITY", "TAG"];

type Condition = { kind: PrereqKind; target: string; intValue: string; featId: number | null; featName: string };
type Group = { conditions: Condition[] };

const emptyCondition = (): Condition => ({ kind: "ABILITY_SCORE", target: "STR", intValue: "13", featId: null, featName: "" });

/** Textos de la dote en un idioma. */
type TextState = { name: string; description: string; prerequisitesText: string; benefit: string; normal: string; special: string; source: string };
type TextKey = keyof TextState;

const emptyText = (): TextState => ({ name: "", description: "", prerequisitesText: "", benefit: "", normal: "", special: "", source: "" });
const toTextState = (t?: FeatText | null): TextState => {
  const base = emptyText();
  if (!t) return base;
  for (const key of Object.keys(base) as TextKey[]) base[key] = t[key] ?? "";
  return base;
};
const hasContent = (t: TextState) => Object.values(t).some((v) => v.trim());

/** Código interno a partir del nombre: "Soltura con un arma" → "SOLTURA_CON_UN_ARMA". */
const toCode = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60);

function FeatPicker({ value, onPick, excludeId }: { value: { id: number | null; name: string }; onPick: (id: number, name: string) => void; excludeId?: number }) {
  const t = useTranslations("featForm");
  const [query, setQuery] = useState(value.name);
  useEffect(() => setQuery(value.name), [value.name]);
  const q = useDebouncedValue(query.trim(), 300);
  const [open, setOpen] = useState(false);
  const results = useAsync(() => getFeats(0, 8, undefined, q), [q], { enabled: open && q.length >= 2 });
  const options = (results.data?.content ?? []).filter((f) => f.id !== excludeId);

  return (
    <div className="relative">
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder={t("searchFeat")}
        aria-label={t("requiredFeat")}
        invalid={!value.id && query.length > 0 && !open}
      />
      {open && q.length >= 2 && options.length > 0 ? (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-[var(--radius-control)] border border-line bg-paper py-1 shadow-[var(--shadow-float)]">
          {options.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-moss-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(f.id!, f.name);
                  setQuery(f.name);
                  setOpen(false);
                }}
              >
                {f.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ConditionRow({ c, onChange, onRemove, featId }: { c: Condition; onChange: (c: Condition) => void; onRemove: () => void; featId?: number }) {
  const t = useTranslations("featForm");
  const tp = useTranslations("prereqs");
  const needsValue = NEEDS_VALUE.includes(c.kind);
  const needsTarget = NEEDS_TARGET.includes(c.kind);
  return (
    <div className="grid grid-cols-[1fr_auto] items-start gap-2 sm:grid-cols-[12rem_1fr_6rem_auto]">
      <Select
        aria-label={t("requirementType")}
        value={c.kind}
        onChange={(e) => {
          const kind = e.target.value as PrereqKind;
          onChange({ ...c, kind, target: kind === "ABILITY_SCORE" ? "STR" : "", intValue: NEEDS_VALUE.includes(kind) ? c.intValue : "", featId: null, featName: "" });
        }}
        className="col-span-1"
      >
        {PREREQ_KINDS.map((k) => <option key={k} value={k}>{tp(`kinds.${k}`)}</option>)}
      </Select>
      <div className="order-3 col-span-2 sm:order-none sm:col-span-1">
        {c.kind === "FEAT" ? (
          <FeatPicker value={{ id: c.featId, name: c.featName }} excludeId={featId} onPick={(id, name) => onChange({ ...c, featId: id, featName: name })} />
        ) : c.kind === "ABILITY_SCORE" ? (
          <Select aria-label={tp("ability")} value={c.target} onChange={(e) => onChange({ ...c, target: e.target.value })}>
            {ABILITIES.map((code) => <option key={code} value={code}>{tp(`abilityLong.${code}`)}</option>)}
          </Select>
        ) : needsTarget ? (
          <Input aria-label={t("requirementDetail")} value={c.target} onChange={(e) => onChange({ ...c, target: e.target.value })} placeholder={c.kind === "SKILL_RANKS" ? tp("skill") : c.kind === "CLASS_LEVEL" ? tp("class") : t("detail")} />
        ) : (
          <span className="block h-10" />
        )}
      </div>
      <div className="order-4 sm:order-none">
        {needsValue ? (
          <Input aria-label={t("value")} type="number" inputMode="numeric" value={c.intValue} onChange={(e) => onChange({ ...c, intValue: e.target.value })} placeholder={t("value")} />
        ) : null}
      </div>
      <IconButton icon="trash" label={t("removeRequirement")} variant="danger" onClick={onRemove} className="order-2 sm:order-none" />
    </div>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  /** Id de la dote a editar; si no se pasa, se crea una nueva. */
  featId?: number | null;
  /** true en administración: la dote queda oficial. */
  official: boolean;
  scopeNote: string;
  onSaved: (feat: Feat) => void;
};

/**
 * Formulario de dote compartido por contenido casero y administración. Los textos se cargan
 * por idioma (pestañas ES/EN); alcanza con uno.
 */
export function FeatFormModal({ open, onClose, featId, official, scopeNote, onSaved }: Props) {
  const t = useTranslations("featForm");
  const tf = useTranslations("feats");
  const tc = useTranslations("common");
  const featTypeLabel = useFeatTypeLabel();
  const uiLocale = useLocale() as AppLocale;
  const editing = Boolean(featId);
  const raw = useAsync(() => getRawFeat(featId!), [featId, open], { enabled: open && editing });
  const stored = useAsync(() => getFeatTranslations(featId!), [featId, open], { enabled: open && editing });
  const [code, setCode] = useState("");
  const [tipo, setTipo] = useState<FeatType | "">("");
  const [texts, setTexts] = useState<Record<AppLocale, TextState>>({ es: emptyText(), en: emptyText() });
  const [lang, setLang] = useState<AppLocale>(uiLocale);
  const [groups, setGroups] = useState<Group[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setError(null);
    setLang(uiLocale);
    if (!editing) {
      setCode("");
      setTipo("");
      setTexts({ es: emptyText(), en: emptyText() });
      setGroups([]);
    }
  }, [open, editing, uiLocale]);

  useEffect(() => {
    const f = raw.data;
    if (!open || !editing || !f || !stored.data) return;
    setCode(f.code ?? "");
    setTipo((f.tipo?.[0] as FeatType) ?? "");
    setTexts({ es: toTextState(stored.data.es), en: toTextState(stored.data.en) });
    if (!stored.data[uiLocale] && f.contentLocale) setLang(f.contentLocale);
    setGroups(
      [...(f.prereqGroups ?? [])]
        .sort((a, b) => a.groupIndex - b.groupIndex)
        .map((g) => ({
          conditions: g.conditions.map((c) => ({
            kind: c.kind,
            target: c.target ?? "",
            intValue: c.intValue != null ? String(c.intValue) : "",
            featId: c.featId ?? null,
            featName: c.featName ?? (c.featId ? `#${c.featId}` : ""),
          })),
        }))
    );
  }, [open, editing, raw.data, stored.data, uiLocale]);

  const setText = (key: TextKey, value: string) => {
    setTexts((all) => ({ ...all, [lang]: { ...all[lang], [key]: value } }));
    setErrors((e) => ({ ...e, [`${lang}.${key}`]: "" }));
  };
  const current = texts[lang];

  const updateCondition = (gi: number, ci: number, c: Condition | null) =>
    setGroups((gs) =>
      gs
        .map((g, i) => (i !== gi ? g : { conditions: c ? g.conditions.map((x, j) => (j === ci ? c : x)) : g.conditions.filter((_, j) => j !== ci) }))
        .filter((g) => g.conditions.length > 0)
    );

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    const filled = LOCALES.filter((l) => hasContent(texts[l]));
    for (const l of filled.length ? filled : [lang]) {
      if (!texts[l].name.trim()) next[`${l}.name`] = t("errors.name");
      if (!texts[l].benefit.trim()) next[`${l}.benefit`] = t("errors.benefit");
    }
    const invalidFeat = groups.some((g) => g.conditions.some((c) => c.kind === "FEAT" && !c.featId));
    if (Object.keys(next).length || invalidFeat) {
      setErrors(next);
      setError(invalidFeat ? t("errors.pickFeat") : tc("checkFields"));
      const badLang = LOCALES.find((l) => Object.keys(next).some((k) => k.startsWith(`${l}.`)));
      if (badLang) setLang(badLang);
      return;
    }
    const prereqGroups: ApiPrereqGroup[] = groups.map((g, i) => ({
      groupIndex: i,
      conditions: g.conditions.map((c) => ({
        kind: c.kind,
        target: c.kind === "FEAT" ? null : c.target.trim() || null,
        intValue: c.intValue.trim() ? Number.parseInt(c.intValue, 10) : null,
        featId: c.kind === "FEAT" ? c.featId : null,
      })),
    }));
    const translations: Translations<FeatText> = {};
    for (const l of filled) {
      const x = texts[l];
      translations[l] = {
        name: x.name.trim(),
        description: x.description.trim() || null,
        prerequisitesText: x.prerequisitesText.trim() || null,
        benefit: x.benefit.trim(),
        normal: x.normal.trim() || null,
        special: x.special.trim() || null,
        source: x.source.trim() || null,
      };
    }
    const firstName = translations[uiLocale]?.name ?? translations[filled[0]]!.name;
    setSaving(true);
    setError(null);
    try {
      const saved = await saveFeat(featId ?? null, {
        code: code.trim() || toCode(firstName),
        tipo: tipo ? [tipo] : [],
        prereqGroups,
        official: editing ? undefined : official,
        translations,
      });
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  const area = (key: TextKey, opts: { required?: boolean; hint?: boolean; rows?: number } = {}) => (
    <Field
      label={t(`fields.${key}`)}
      error={errors[`${lang}.${key}`]}
      required={opts.required}
      hint={opts.hint ? t(`hints.${key}`) : undefined}
      className="sm:col-span-2"
    >
      {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} lang={lang} rows={opts.rows ?? 3} value={current[key]} onChange={(e) => setText(key, e.target.value)} />}
    </Field>
  );

  const loading = editing && (raw.loading || stored.loading);
  const loadError = editing ? raw.error ?? stored.error : null;
  const invalidTabs = Object.fromEntries(LOCALES.map((l) => [l, Object.entries(errors).some(([k, v]) => v && k.startsWith(`${l}.`))]));
  const displayName = texts[uiLocale].name || texts[lang].name;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="xl"
      title={editing ? t("editTitle", { name: displayName || tf("feat") }) : t("newTitle")}
      description={scopeNote}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-dote" loading={saving} loadingText={tc("saving")} disabled={loading}>
            {editing ? tc("saveChanges") : t("create")}
          </Button>
        </>
      }
    >
      {loading ? (
        <LoadingState label={t("loading")} />
      ) : loadError ? (
        <Alert tone="error">{loadError}</Alert>
      ) : (
        <form id="form-dote" onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
          {error ? <Alert tone="error">{error}</Alert> : null}
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-lg font-bold">{t("sections.classification")}</legend>
            <Field label={t("fields.type")}>
              {(p) => (
                <Select id={p.id} value={tipo} onChange={(e) => setTipo(e.target.value as FeatType | "")}>
                  <option value="">{featTypeLabel("GENERAL")}</option>
                  {FEAT_TYPES.filter((x) => x !== "GENERAL").map((x) => <option key={x} value={x}>{featTypeLabel(x)}</option>)}
                </Select>
              )}
            </Field>
            <Field label={t("fields.code")} error={errors.code} hint={t("hints.code")}>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={255} value={code} onChange={(e) => setCode(e.target.value)} placeholder={toCode(displayName) || t("codePlaceholder")} />}
            </Field>
          </fieldset>

          <fieldset>
            <legend className="mb-1 font-display text-lg font-bold">{tf("prerequisites")}</legend>
            <p className="mb-3 text-sm text-ink-faint">{t("prereqHint")}</p>
            <div className="flex flex-col gap-3">
              {groups.map((g, gi) => (
                <div key={gi} className="rounded-[var(--radius-card)] border border-line bg-vellum/60 p-3">
                  <p className="mb-2 text-sm font-semibold text-ink-soft">{groups.length > 1 ? t("option", { n: gi + 1 }) : t("requirements")}</p>
                  <div className="flex flex-col gap-2">
                    {g.conditions.map((c, ci) => (
                      <ConditionRow key={ci} c={c} featId={featId ?? undefined} onChange={(nc) => updateCondition(gi, ci, nc)} onRemove={() => updateCondition(gi, ci, null)} />
                    ))}
                  </div>
                  <Button variant="ghost" size="sm" icon="plus" className="mt-2" onClick={() => setGroups((gs) => gs.map((x, i) => (i === gi ? { conditions: [...x.conditions, emptyCondition()] } : x)))}>
                    {t("addRequirement")}
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="secondary" size="sm" icon="plus" className="mt-3" onClick={() => setGroups((gs) => [...gs, { conditions: [emptyCondition()] }])}>
              {groups.length === 0 ? t("addPrerequisites") : t("addOption")}
            </Button>
          </fieldset>

          <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-line bg-vellum/40 p-4 sm:p-5">
            <LanguageTabs value={lang} onChange={setLang} filled={{ es: hasContent(texts.es), en: hasContent(texts.en) }} invalid={invalidTabs} />
            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 font-display text-lg font-bold">{t("sections.texts")}</legend>
              <Field label={t("fields.name")} error={errors[`${lang}.name`]} required>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} lang={lang} maxLength={255} value={current.name} onChange={(e) => setText("name", e.target.value)} placeholder={t(`placeholders.${lang}.name`)} />}
              </Field>
              <Field label={t("fields.source")} error={errors[`${lang}.source`]}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} lang={lang} maxLength={255} value={current.source} onChange={(e) => setText("source", e.target.value)} placeholder={t(`placeholders.${lang}.source`)} />}
              </Field>
              {area("description", { hint: true, rows: 2 })}
              {area("prerequisitesText", { hint: true, rows: 2 })}
              {area("benefit", { required: true, rows: 5 })}
              {area("normal", { hint: true })}
              {area("special", { hint: true })}
            </fieldset>
          </div>
        </form>
      )}
    </Modal>
  );
}
