"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  createSpell,
  getSpellClasses,
  getSpellSchools,
  getSpellTranslations,
  updateSpell,
  type Spell,
  type SpellPayload,
  type SpellText,
} from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { LOCALES, type AppLocale } from "@/i18n/config";
import type { Translations } from "@/types/content";
import { Alert, Button, Checkbox, Field, IconButton, Input, LoadingState, Modal, Select, Textarea } from "@/components/ui";
import { LanguageTabs } from "@/components/content/LanguageTabs";

/** Campos que se cargan por idioma. */
type TextState = {
  name: string;
  castingTime: string;
  rangeText: string;
  areaText: string;
  target: string;
  durationText: string;
  savingThrow: string;
  materialDesc: string;
  focusDesc: string;
  divineFocusDesc: string;
  summary: string;
  description: string;
  source: string;
};
type TextKey = keyof TextState;

type FormState = {
  schoolCode: string;
  subschoolId: string;
  spellResistance: boolean;
  componentsV: boolean;
  componentsS: boolean;
  componentsM: boolean;
  componentsF: boolean;
  componentsDf: boolean;
  classLevels: Record<string, number>;
  texts: Record<AppLocale, TextState>;
};

const emptyText = (): TextState => ({
  name: "", castingTime: "", rangeText: "", areaText: "", target: "", durationText: "", savingThrow: "",
  materialDesc: "", focusDesc: "", divineFocusDesc: "", summary: "", description: "", source: "",
});

const toTextState = (t?: SpellText | null): TextState => {
  const base = emptyText();
  if (!t) return base;
  for (const key of Object.keys(base) as TextKey[]) base[key] = t[key] ?? "";
  return base;
};

const fromSpell = (s?: Spell | null, translations?: Translations<SpellText>): FormState => ({
  schoolCode: s?.schoolCode ?? "",
  subschoolId: s?.subschoolId ? String(s.subschoolId) : "",
  spellResistance: Boolean(s?.spellResistance),
  componentsV: Boolean(s?.componentsV),
  componentsS: Boolean(s?.componentsS),
  componentsM: Boolean(s?.componentsM),
  componentsF: Boolean(s?.componentsF),
  componentsDf: Boolean(s?.componentsDf),
  classLevels: { ...(s?.classLevels ?? {}) },
  texts: { es: toTextState(translations?.es), en: toTextState(translations?.en) },
});

const hasContent = (t: TextState) => Object.values(t).some((v) => v.trim());
const orNull = (v: string) => (v.trim() ? v.trim() : null);

type Props = {
  open: boolean;
  onClose: () => void;
  /** Conjuro a editar; si no se pasa, se crea uno nuevo. */
  spell?: Spell | null;
  /** Texto que explica si el conjuro queda oficial o casero. */
  scopeNote: string;
  onSaved: (spell: Spell) => void;
};

/**
 * Formulario de conjuro compartido por contenido casero y administración. Los textos se
 * cargan por idioma (pestañas ES/EN); alcanza con uno.
 */
export function SpellFormModal({ open, onClose, spell, scopeNote, onSaved }: Props) {
  const t = useTranslations("spellForm");
  const ts = useTranslations("spells");
  const tc = useTranslations("common");
  const uiLocale = useLocale() as AppLocale;
  const editing = Boolean(spell?.id);
  const classes = useAsync(getSpellClasses, [], { enabled: open });
  const schools = useAsync(getSpellSchools, [], { enabled: open });
  const stored = useAsync(() => getSpellTranslations(spell!.id!), [spell?.id], { enabled: open && editing });
  const [form, setForm] = useState<FormState>(fromSpell(spell));
  const [lang, setLang] = useState<AppLocale>(uiLocale);
  const [newClass, setNewClass] = useState("");
  const [newLevel, setNewLevel] = useState("1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(fromSpell(spell, stored.data));
    setLang(spell?.contentLocale && !stored.data?.[uiLocale] ? spell.contentLocale : uiLocale);
    setErrors({});
    setError(null);
    setNewClass("");
    setNewLevel("1");
  }, [open, spell, stored.data, uiLocale]);

  const subschools = useMemo(
    () => schools.data?.find((s) => s.code === form.schoolCode)?.subschools ?? [],
    [schools.data, form.schoolCode]
  );
  const classNames = useMemo(() => Object.fromEntries((classes.data ?? []).map((c) => [c.code, c.name])), [classes.data]);

  const set = <K extends Exclude<keyof FormState, "texts">>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };
  const setText = (key: TextKey, value: string) => {
    setForm((f) => ({ ...f, texts: { ...f.texts, [lang]: { ...f.texts[lang], [key]: value } } }));
    setErrors((e) => ({ ...e, [`${lang}.${key}`]: "" }));
  };
  const current = form.texts[lang];

  const text = (key: TextKey, opts: { required?: boolean; max?: number; className?: string; placeholder?: boolean } = {}) => (
    <Field label={t(`fields.${key}`)} error={errors[`${lang}.${key}`]} required={opts.required} className={opts.className}>
      {(p) => (
        <Input
          id={p.id}
          aria-describedby={p.describedBy}
          invalid={p.invalid}
          lang={lang}
          maxLength={opts.max}
          placeholder={opts.placeholder ? t(`placeholders.${lang}.${key}`) : undefined}
          value={current[key]}
          onChange={(e) => setText(key, e.target.value)}
        />
      )}
    </Field>
  );

  const addClassLevel = () => {
    if (!newClass) return;
    set("classLevels", { ...form.classLevels, [newClass]: Number(newLevel) });
    setNewClass("");
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.schoolCode) next.schoolCode = t("errors.school");
    if (Object.keys(form.classLevels).length === 0) next.classLevels = t("errors.classLevels");
    const filled = LOCALES.filter((l) => hasContent(form.texts[l]));
    if (filled.length === 0) {
      next[`${lang}.name`] = t("errors.name");
      next[`${lang}.description`] = t("errors.description");
    }
    for (const l of filled) {
      if (!form.texts[l].name.trim()) next[`${l}.name`] = t("errors.name");
      if (!form.texts[l].description.trim()) next[`${l}.description`] = t("errors.description");
    }
    if (Object.keys(next).length) {
      setErrors(next);
      setError(tc("checkFields"));
      const badLang = LOCALES.find((l) => Object.keys(next).some((k) => k.startsWith(`${l}.`)));
      if (badLang) setLang(badLang);
      return;
    }

    const translations: Translations<SpellText> = {};
    for (const l of filled) {
      const x = form.texts[l];
      translations[l] = {
        name: x.name.trim(),
        castingTime: orNull(x.castingTime),
        rangeText: orNull(x.rangeText),
        areaText: orNull(x.areaText),
        target: orNull(x.target),
        durationText: orNull(x.durationText),
        savingThrow: orNull(x.savingThrow),
        materialDesc: form.componentsM ? orNull(x.materialDesc) : null,
        focusDesc: form.componentsF ? orNull(x.focusDesc) : null,
        divineFocusDesc: form.componentsDf ? orNull(x.divineFocusDesc) : null,
        summary: orNull(x.summary),
        description: x.description.trim(),
        source: orNull(x.source),
      };
    }
    const payload: SpellPayload = {
      schoolCode: form.schoolCode,
      subschoolId: form.subschoolId ? Number(form.subschoolId) : null,
      spellResistance: form.spellResistance,
      componentsV: form.componentsV,
      componentsS: form.componentsS,
      componentsM: form.componentsM,
      componentsF: form.componentsF,
      componentsDf: form.componentsDf,
      classLevels: form.classLevels,
      translations,
    };

    setSaving(true);
    setError(null);
    try {
      const saved = spell?.id ? await updateSpell(spell.id, payload) : await createSpell(payload);
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  const filledTabs = { es: hasContent(form.texts.es), en: hasContent(form.texts.en) };
  const invalidTabs = Object.fromEntries(
    LOCALES.map((l) => [l, Object.entries(errors).some(([k, v]) => v && k.startsWith(`${l}.`))])
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="xl"
      title={editing ? t("editTitle", { name: spell?.name ?? "" }) : t("newTitle")}
      description={scopeNote}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-conjuro" loading={saving} loadingText={tc("saving")} disabled={stored.loading}>
            {editing ? tc("saveChanges") : t("create")}
          </Button>
        </>
      }
    >
      {stored.loading ? (
        <LoadingState />
      ) : (
        <form id="form-conjuro" onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
          {error ? <Alert tone="error">{error}</Alert> : null}
          {stored.error ? <Alert tone="error">{stored.error}</Alert> : null}

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-lg font-bold">{t("sections.classification")}</legend>
            <Field label={t("fields.school")} error={errors.schoolCode} required>
              {(p) => (
                <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.schoolCode} onChange={(e) => { set("schoolCode", e.target.value); set("subschoolId", ""); }}>
                  <option value="">{t("chooseSchool")}</option>
                  {(schools.data ?? []).map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                </Select>
              )}
            </Field>
            <Field label={t("fields.subschool")}>
              {(p) => (
                <Select id={p.id} value={form.subschoolId} disabled={subschools.length === 0} onChange={(e) => set("subschoolId", e.target.value)}>
                  <option value="">{ts("none")}</option>
                  {subschools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              )}
            </Field>
          </fieldset>

          <fieldset>
            <legend className="mb-1 font-display text-lg font-bold">{t("sections.classes")}</legend>
            <p className="mb-3 text-sm text-ink-faint">{t("classesHint")}</p>
            <div className="flex flex-wrap items-end gap-2">
              <Field label={t("fields.class")} className="min-w-48 flex-1">
                {(p) => (
                  <Select id={p.id} value={newClass} onChange={(e) => setNewClass(e.target.value)}>
                    <option value="">{t("chooseClass")}</option>
                    {(classes.data ?? []).filter((c) => !(c.code in form.classLevels)).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </Select>
                )}
              </Field>
              <Field label={ts("level")} className="w-24">
                {(p) => (
                  <Select id={p.id} value={newLevel} onChange={(e) => setNewLevel(e.target.value)}>
                    {Array.from({ length: 10 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                  </Select>
                )}
              </Field>
              <Button variant="secondary" icon="plus" onClick={addClassLevel} disabled={!newClass}>{tc("add")}</Button>
            </div>
            {Object.keys(form.classLevels).length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {Object.entries(form.classLevels).map(([code, level]) => (
                  <li key={code} className="inline-flex items-center gap-1 rounded-full border border-moss-200 bg-moss-50 py-0.5 pl-3 pr-1 text-sm font-semibold text-moss-800">
                    {classNames[code] ?? code} {level}
                    <IconButton
                      icon="x"
                      size="sm"
                      label={tc("removeItem", { name: classNames[code] ?? code })}
                      className="h-6 w-6"
                      onClick={() => {
                        const next = { ...form.classLevels };
                        delete next[code];
                        set("classLevels", next);
                      }}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
            {errors.classLevels ? <p className="mt-2 text-sm text-blood">{errors.classLevels}</p> : null}
          </fieldset>

          <fieldset>
            <legend className="mb-3 font-display text-lg font-bold">{t("sections.components")}</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Checkbox label={t("components.verbal")} checked={form.componentsV} onChange={(e) => set("componentsV", e.target.checked)} />
              <Checkbox label={t("components.somatic")} checked={form.componentsS} onChange={(e) => set("componentsS", e.target.checked)} />
              <Checkbox label={t("components.material")} checked={form.componentsM} onChange={(e) => set("componentsM", e.target.checked)} />
              <Checkbox label={t("components.focus")} checked={form.componentsF} onChange={(e) => set("componentsF", e.target.checked)} />
              <Checkbox label={t("components.divineFocus")} checked={form.componentsDf} onChange={(e) => set("componentsDf", e.target.checked)} />
            </div>
            <Checkbox className="mt-3" label={t("allowsSpellResistance")} checked={form.spellResistance} onChange={(e) => set("spellResistance", e.target.checked)} />
          </fieldset>

          <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-line bg-vellum/40 p-4 sm:p-5">
            <LanguageTabs value={lang} onChange={setLang} filled={filledTabs} invalid={invalidTabs} />

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 font-display text-lg font-bold">{t("sections.identification")}</legend>
              {text("name", { required: true, max: 255, placeholder: true, className: "sm:col-span-2" })}
            </fieldset>

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 font-display text-lg font-bold">{t("sections.casting")}</legend>
              {text("castingTime", { max: 128, placeholder: true })}
              {text("rangeText", { max: 255, placeholder: true })}
              {text("areaText", { max: 255, placeholder: true })}
              {text("target", { max: 512, placeholder: true })}
              {text("durationText", { max: 255, placeholder: true })}
              {text("savingThrow", { max: 255, placeholder: true })}
              {form.componentsM ? text("materialDesc", { max: 1024, placeholder: true }) : null}
              {form.componentsF ? text("focusDesc", { max: 1024 }) : null}
              {form.componentsDf ? text("divineFocusDesc", { max: 1024 }) : null}
            </fieldset>

            <fieldset className="flex flex-col gap-4">
              <legend className="mb-3 font-display text-lg font-bold">{t("sections.description")}</legend>
              <Field label={t("fields.summary")} hint={t("summaryHint")} error={errors[`${lang}.summary`]}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} lang={lang} maxLength={512} value={current.summary} onChange={(e) => setText("summary", e.target.value)} />}
              </Field>
              <Field label={t("fields.description")} error={errors[`${lang}.description`]} required>
                {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} lang={lang} rows={7} value={current.description} onChange={(e) => setText("description", e.target.value)} />}
              </Field>
              {text("source", { max: 255, placeholder: true })}
            </fieldset>
          </div>
        </form>
      )}
    </Modal>
  );
}
