"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { RuleCreateRequest, RuleResponse, RuleText } from "@/types/rules";
import type { Translations } from "@/types/content";
import { getRuleTranslations } from "@/api/rulesApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { LOCALES, type AppLocale } from "@/i18n/config";
import { Alert, Button, Field, Input, LoadingState, Modal, Textarea } from "@/components/ui";
import { LanguageTabs } from "@/components/content/LanguageTabs";

type Props = {
  open: boolean;
  onClose: () => void;
  rule?: RuleResponse | null;
  scopeNote: string;
  /** Guarda la regla (crear o editar) y devuelve el resultado. */
  save: (req: RuleCreateRequest, id?: number) => Promise<RuleResponse>;
  onSaved: (rule: RuleResponse) => void;
};

type TextState = { name: string; description: string; books: string; pages: string };
type TextKey = keyof TextState;

const emptyText = (): TextState => ({ name: "", description: "", books: "", pages: "" });
const toTextState = (t?: RuleText | null): TextState => ({
  name: t?.name ?? "",
  description: t?.description ?? "",
  books: t?.books ?? "",
  pages: t?.pages ?? "",
});
const hasContent = (t: TextState) => Object.values(t).some((v) => v.trim());

/** Formulario de regla; los textos se cargan por idioma (pestañas ES/EN). */
export function RuleFormModal({ open, onClose, rule, scopeNote, save, onSaved }: Props) {
  const t = useTranslations("ruleForm");
  const tc = useTranslations("common");
  const uiLocale = useLocale() as AppLocale;
  const editing = Boolean(rule?.id);
  const stored = useAsync(() => getRuleTranslations(rule!.id), [rule?.id, open], { enabled: open && editing });
  const [texts, setTexts] = useState<Record<AppLocale, TextState>>({ es: emptyText(), en: emptyText() });
  const [lang, setLang] = useState<AppLocale>(uiLocale);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTexts({ es: toTextState(stored.data?.es), en: toTextState(stored.data?.en) });
    setLang(rule?.contentLocale && stored.data && !stored.data[uiLocale] ? rule.contentLocale : uiLocale);
    setErrors({});
    setError(null);
  }, [open, rule, stored.data, uiLocale]);

  const setText = (key: TextKey, value: string) => {
    setTexts((all) => ({ ...all, [lang]: { ...all[lang], [key]: value } }));
    setErrors((e) => ({ ...e, [`${lang}.${key}`]: "" }));
  };
  const current = texts[lang];

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    const filled = LOCALES.filter((l) => hasContent(texts[l]));
    for (const l of filled.length ? filled : [lang]) {
      if (!texts[l].name.trim()) next[`${l}.name`] = t("errors.name");
      if (!texts[l].description.trim()) next[`${l}.description`] = t("errors.description");
    }
    if (Object.keys(next).length) {
      setErrors(next);
      const badLang = LOCALES.find((l) => Object.keys(next).some((k) => k.startsWith(`${l}.`)));
      if (badLang) setLang(badLang);
      return;
    }
    const translations: Translations<RuleText> = {};
    for (const l of filled) {
      const x = texts[l];
      translations[l] = {
        name: x.name.trim(),
        description: x.description.trim(),
        books: x.books.trim() || null,
        pages: x.pages.trim() || null,
      };
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await save({ translations }, rule?.id);
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  const input = (key: TextKey, opts: { required?: boolean; max: number; className?: string; autoFocus?: boolean }) => (
    <Field label={t(`fields.${key}`)} error={errors[`${lang}.${key}`]} required={opts.required} className={opts.className}>
      {(p) => (
        <Input
          id={p.id}
          aria-describedby={p.describedBy}
          invalid={p.invalid}
          data-autofocus={opts.autoFocus || undefined}
          lang={lang}
          maxLength={opts.max}
          value={current[key]}
          onChange={(e) => setText(key, e.target.value)}
          placeholder={t(`placeholders.${lang}.${key}`)}
        />
      )}
    </Field>
  );

  const invalidTabs = Object.fromEntries(LOCALES.map((l) => [l, Object.entries(errors).some(([k, v]) => v && k.startsWith(`${l}.`))]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="lg"
      title={rule ? t("editTitle", { name: rule.name }) : t("newTitle")}
      description={scopeNote}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-regla" loading={saving} loadingText={tc("saving")} disabled={stored.loading}>
            {rule ? tc("saveChanges") : t("create")}
          </Button>
        </>
      }
    >
      {stored.loading ? (
        <LoadingState />
      ) : (
        <form id="form-regla" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
          {stored.error ? <Alert tone="error" className="sm:col-span-2">{stored.error}</Alert> : null}
          <LanguageTabs
            className="sm:col-span-2"
            value={lang}
            onChange={setLang}
            filled={{ es: hasContent(texts.es), en: hasContent(texts.en) }}
            invalid={invalidTabs}
          />
          {input("name", { required: true, max: 200, className: "sm:col-span-2", autoFocus: true })}
          <Field label={t("fields.description")} error={errors[`${lang}.description`]} required className="sm:col-span-2">
            {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} lang={lang} rows={8} value={current.description} onChange={(e) => setText("description", e.target.value)} />}
          </Field>
          {input("books", { max: 200 })}
          {input("pages", { max: 100 })}
        </form>
      )}
    </Modal>
  );
}
