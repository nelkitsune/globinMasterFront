"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createItem, getItem, getItemTranslations, updateItem } from "@/api/itemsApi";
import { getCodexFacets } from "@/api/codexApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { itemSchemaOf } from "@/lib/items/schema";
import { LOCALES, type AppLocale } from "@/i18n/config";
import { Alert, Button, Checkbox, Field, Input, LoadingState, Modal, Select, Textarea } from "@/components/ui";
import { LanguageTabs } from "@/components/content/LanguageTabs";
import { useCodexValueLabel } from "@/components/codex/typeDisplay";
import type { CodexItem } from "@/types/codex";
import type { EditionCode, Translations } from "@/types/content";
import type { ItemRequest, ItemResponse, ItemText } from "@/types/items";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Objeto casero a editar. */
  itemId?: number | null;
  /** Objeto (oficial o casero) a duplicar: el formulario arranca con sus datos y crea uno nuevo. */
  duplicateFrom?: number | null;
  edition?: EditionCode;
  scopeNote: string;
  onSaved: (item: ItemResponse) => void;
};

type TextState = { name: string; description: string };
type Num = string;
type FormState = {
  category: string;
  subtype: string;
  priceGp: Num;
  weight: Num;
  weaponHandling: string;
  damageSmall: string;
  damageMedium: string;
  critRange: Num;
  critMult: Num;
  rangeFt: Num;
  armorType: string;
  armorBonus: Num;
  maxDex: Num;
  armorCheckPenalty: Num;
  spellFailure: Num;
  damageTypes: string[];
  weaponGroups: string[];
  properties: string[];
  slot: string;
  casterLevel: Num;
  auraSchool: string;
  charges: Num;
};

const MAX_NAME = 256;
const MAX_DESCRIPTION = 20000;

const emptyText = (): TextState => ({ name: "", description: "" });
const emptyForm = (): FormState => ({
  category: "WEAPON",
  subtype: "",
  priceGp: "",
  weight: "",
  weaponHandling: "",
  damageSmall: "",
  damageMedium: "",
  critRange: "",
  critMult: "",
  rangeFt: "",
  armorType: "",
  armorBonus: "",
  maxDex: "",
  armorCheckPenalty: "",
  spellFailure: "",
  damageTypes: [],
  weaponGroups: [],
  properties: [],
  slot: "",
  casterLevel: "",
  auraSchool: "",
  charges: "",
});
const str = (n: number | null | undefined) => (n == null ? "" : String(n));
const hasContent = (t: TextState) => Boolean(t.name.trim() || t.description.trim());

/** Datos de una ficha en el formulario. Lo que este esquema no admite (otra categoría, códigos) se descarta. */
function fromCard(card: CodexItem, edition: EditionCode): FormState {
  const schema = itemSchemaOf(edition);
  const category = schema?.categories[card.category] ? card.category : "OTHER";
  const cat = schema?.categories[category];
  const keep = (code: string | undefined | null, list: readonly string[] | undefined) => (code && list?.includes(code) ? code : "");
  return {
    ...emptyForm(),
    category,
    subtype: keep(card.subtype?.code, cat?.subtypes),
    priceGp: card.priceCp == null ? "" : String(card.priceCp / 100),
    weight: card.weight == null ? "" : String(Number(card.weight)),
    ...(cat?.group === "weapon"
      ? {
          weaponHandling: keep(card.handling?.code, schema?.handling),
          damageSmall: card.damageSmall ?? "",
          damageMedium: card.damageMedium ?? "",
          critRange: str(card.critRange),
          critMult: str(card.critMult),
          rangeFt: str(card.rangeFt),
          damageTypes: card.damageTypes.map((d) => d.code).filter((c) => schema?.damageTypes.includes(c)),
          weaponGroups: card.weaponGroups.map((g) => g.code),
          properties: card.properties.map((p) => p.code),
        }
      : {}),
    ...(cat?.group === "armor"
      ? {
          armorType: keep(card.armorType?.code, cat.armorTypes),
          armorBonus: str(card.armorBonus),
          maxDex: str(card.maxDex),
          armorCheckPenalty: str(card.armorCheckPenalty),
          spellFailure: str(card.spellFailure),
        }
      : {}),
    ...(cat?.group === "magic"
      ? {
          slot: card.subtype?.code === "ring" ? "" : keep(card.slot?.code, schema?.slots),
          casterLevel: str(card.casterLevel),
          auraSchool: keep(card.auraSchool, schema?.auraSchools),
          charges: str(card.charges),
        }
      : {}),
  };
}

/**
 * Formulario de un objeto casero. Los campos dependen de la categoría y de la edición (`lib/items/schema.ts`);
 * los textos se cargan por idioma (pestañas ES/EN). Sirve también para duplicar un objeto del Codex.
 */
export function ItemFormModal({ open, onClose, itemId, duplicateFrom, edition = "PF1E", scopeNote, onSaved }: Props) {
  const t = useTranslations("itemForm");
  const tc = useTranslations("common");
  const v = useCodexValueLabel();
  const uiLocale = useLocale() as AppLocale;
  const schema = itemSchemaOf(edition);
  const sourceId = itemId ?? duplicateFrom ?? null;
  const editing = Boolean(itemId);
  const stored = useAsync(
    async () => {
      const [item, texts] = await Promise.all([getItem(sourceId!), getItemTranslations(sourceId!)]);
      return { item, texts };
    },
    [sourceId, open],
    { enabled: open && sourceId != null }
  );
  const facets = useAsync(() => getCodexFacets(edition, "items", uiLocale), [edition, uiLocale], { enabled: open });
  const [form, setForm] = useState<FormState>(emptyForm);
  const [texts, setTexts] = useState<Record<AppLocale, TextState>>({ es: emptyText(), en: emptyText() });
  const [lang, setLang] = useState<AppLocale>(uiLocale);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const data = stored.data;
    setForm(data ? fromCard(data.item.item, edition) : emptyForm());
    const loaded = (l: AppLocale): TextState => ({ name: data?.texts[l]?.name ?? "", description: data?.texts[l]?.description ?? "" });
    setTexts({ es: loaded("es"), en: loaded("en") });
    setLang(data && !data.texts[uiLocale] ? (data.item.item.head.contentLocale ?? uiLocale) : uiLocale);
    setErrors({});
    setError(null);
  }, [open, stored.data, edition, uiLocale]);

  /** Nombres de los códigos (subtipos, grupos, propiedades…) en el idioma de la interfaz, desde las facetas. */
  const names = useMemo(() => {
    const out: Record<string, Map<string, string>> = {};
    for (const [param, list] of Object.entries(facets.data?.groups ?? {})) {
      out[param] = new Map(list.map((f) => [f.code, f.name ?? f.code]));
    }
    return out;
  }, [facets.data]);
  const label = (param: string, code: string) => names[param]?.get(code) ?? code;

  if (!schema) return null;
  const cat = schema.categories[form.category] ?? schema.categories.OTHER;
  const weapon = cat.group === "weapon";
  const armor = cat.group === "armor";
  const magic = cat.group === "magic";
  // Ranura: solo el objeto maravilloso la elige (o el que todavía no tiene tipo); el anillo va en la de anillo.
  const choosesSlot = magic && (!form.subtype || form.subtype === "wondrous");
  const maxCharges = magic ? schema.maxCharges[form.subtype] : undefined;
  const subtypeLabel = (c: string) => (cat.ownLabels ? t(`subtypes.${c}`) : label("subtype", c));

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };
  const toggle = (key: "damageTypes" | "weaponGroups" | "properties", code: string) =>
    set(key, form[key].includes(code) ? form[key].filter((c) => c !== code) : [...form[key], code]);
  const setText = (key: keyof TextState, value: string) => {
    setTexts((all) => ({ ...all, [lang]: { ...all[lang], [key]: value } }));
    setErrors((e) => ({ ...e, [`${lang}.${key}`]: "" }));
  };

  /** Número del formulario: vacío = null; con formato o rango inválido, error con el texto `errors.<campo>`. */
  const num = (key: keyof FormState, min: number, max: number, next: Record<string, string>, opts: { decimals?: number } = {}) => {
    const raw = String(form[key]).trim().replace(",", ".");
    if (!raw) return null;
    const n = Number(raw);
    const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
    if (!Number.isFinite(n) || n < min || n > max || decimals > (opts.decimals ?? 0)) {
      next[key] = t("errors.range", { min, max });
      return null;
    }
    return n;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    const filled = LOCALES.filter((l) => hasContent(texts[l]));
    for (const l of filled.length ? filled : [lang]) {
      if (!texts[l].name.trim()) next[`${l}.name`] = t("errors.name");
    }
    const L = schema.limits;
    const priceGp = num("priceGp", 0, L.priceGp, next, { decimals: 2 });
    const weight = num("weight", 0, L.weight, next, { decimals: 2 });
    const damage = (key: "damageSmall" | "damageMedium") => {
      const value = form[key].trim();
      if (value && !schema.damage.test(value)) next[key] = t("errors.damage");
      return value || null;
    };
    const req: ItemRequest = {
      edition,
      category: form.category,
      subtype: form.subtype || null,
      priceCp: priceGp == null ? null : Math.round(priceGp * 100),
      weight,
      weaponHandling: weapon ? form.weaponHandling || null : null,
      damageSmall: weapon ? damage("damageSmall") : null,
      damageMedium: weapon ? damage("damageMedium") : null,
      critRange: weapon ? num("critRange", L.critRange[0], L.critRange[1], next) : null,
      critMult: weapon ? num("critMult", L.critMult[0], L.critMult[1], next) : null,
      rangeFt: weapon ? num("rangeFt", 0, L.rangeFt, next) : null,
      armorType: armor ? form.armorType || null : null,
      armorBonus: armor ? num("armorBonus", 0, L.armor, next) : null,
      maxDex: armor ? num("maxDex", 0, L.armor, next) : null,
      armorCheckPenalty: armor ? num("armorCheckPenalty", 0, L.armor, next) : null,
      spellFailure: armor ? num("spellFailure", 0, L.spellFailure, next) : null,
      damageTypes: weapon ? form.damageTypes : null,
      weaponGroups: weapon ? form.weaponGroups : null,
      properties: weapon ? form.properties : null,
      slot: choosesSlot ? form.slot || null : null,
      casterLevel: magic ? num("casterLevel", L.casterLevel[0], L.casterLevel[1], next) : null,
      auraSchool: magic ? form.auraSchool || null : null,
      charges: maxCharges ? num("charges", 1, maxCharges, next) : null,
      translations: {},
    };
    if (Object.values(next).some(Boolean)) {
      setErrors(next);
      const badLang = LOCALES.find((l) => Object.keys(next).some((k) => k.startsWith(`${l}.`)));
      if (badLang) setLang(badLang);
      return;
    }
    const translations: Translations<ItemText> = {};
    for (const l of filled) {
      translations[l] = { name: texts[l].name.trim(), description: texts[l].description.trim() || null };
    }
    req.translations = translations;
    setSaving(true);
    setError(null);
    try {
      const saved = editing ? await updateItem(itemId!, req) : await createItem(req);
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  const numberField = (key: keyof FormState, opts: { suffix?: string; inputMode?: "numeric" | "decimal" } = {}) => (
    <Field label={t(`fields.${key}`)} error={errors[key]} hint={opts.suffix}>
      {(p) => (
        <Input
          id={p.id}
          aria-describedby={p.describedBy}
          invalid={p.invalid}
          inputMode={opts.inputMode ?? "numeric"}
          value={String(form[key])}
          onChange={(e) => set(key, e.target.value as never)}
        />
      )}
    </Field>
  );

  const select = (key: "subtype" | "weaponHandling" | "armorType" | "slot" | "auraSchool", options: readonly string[], labelOf: (c: string) => string) => (
    <Field label={t(`fields.${key}`)} error={errors[key]}>
      {(p) => (
        <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form[key]} onChange={(e) => set(key, e.target.value)}>
          <option value="">{t("none")}</option>
          {options.map((c) => (
            <option key={c} value={c}>{labelOf(c)}</option>
          ))}
        </Select>
      )}
    </Field>
  );

  const tags = (key: "damageTypes" | "weaponGroups" | "properties", param: string, options: readonly string[]) =>
    options.length ? (
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold text-ink">{t(`fields.${key}`)}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {options.map((c) => (
            <Checkbox key={c} label={label(param, c)} checked={form[key].includes(c)} onChange={() => toggle(key, c)} />
          ))}
        </div>
      </fieldset>
    ) : null;

  const invalidTabs = Object.fromEntries(LOCALES.map((l) => [l, Object.entries(errors).some(([k, x]) => x && k.startsWith(`${l}.`))]));
  const loading = stored.loading || facets.loading;
  const title = editing
    ? t("editTitle", { name: stored.data?.item.item.head.name ?? "" })
    : duplicateFrom
      ? t("duplicateTitle", { name: stored.data?.item.item.head.name ?? "" })
      : t("newTitle");
  // Opciones de grupos y propiedades: las que existen en el Codex de la edición.
  const groupCodes = (facets.data?.groups.weaponGroup ?? []).map((f) => f.code);
  const propertyCodes = (facets.data?.groups.property ?? []).map((f) => f.code);

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="lg"
      title={title}
      description={scopeNote}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-objeto" loading={saving} loadingText={tc("saving")} disabled={loading}>
            {editing ? tc("saveChanges") : t("create")}
          </Button>
        </>
      }
    >
      {loading ? (
        <LoadingState />
      ) : (
        <form id="form-objeto" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
          {stored.error ? <Alert tone="error" className="sm:col-span-2">{stored.error}</Alert> : null}
          {duplicateFrom && stored.data && stored.data.item.item.category !== form.category ? (
            <Alert tone="info" className="sm:col-span-2">{t("duplicateCategory", { category: v("category", stored.data.item.item.category) })}</Alert>
          ) : null}
          <LanguageTabs
            className="sm:col-span-2"
            value={lang}
            onChange={setLang}
            filled={{ es: hasContent(texts.es), en: hasContent(texts.en) }}
            invalid={invalidTabs}
          />
          <Field label={t("fields.name")} error={errors[`${lang}.name`]} required className="sm:col-span-2">
            {(p) => (
              <Input
                id={p.id}
                aria-describedby={p.describedBy}
                invalid={p.invalid}
                data-autofocus
                lang={lang}
                maxLength={MAX_NAME}
                value={texts[lang].name}
                onChange={(e) => setText("name", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("fields.description")} className="sm:col-span-2">
            {(p) => (
              <Textarea
                id={p.id}
                aria-describedby={p.describedBy}
                lang={lang}
                rows={6}
                maxLength={MAX_DESCRIPTION}
                value={texts[lang].description}
                onChange={(e) => setText("description", e.target.value)}
              />
            )}
          </Field>

          <Field label={t("fields.category")} required>
            {(p) => (
              <Select
                id={p.id}
                aria-describedby={p.describedBy}
                value={form.category}
                // Cambiar de categoría vacía los campos que la otra no tiene (el backend los rechazaría).
                onChange={(e) => setForm((f) => ({ ...emptyForm(), category: e.target.value, priceGp: f.priceGp, weight: f.weight }))}
              >
                {Object.keys(schema.categories).map((c) => (
                  <option key={c} value={c}>{v("category", c)}</option>
                ))}
              </Select>
            )}
          </Field>
          {cat.subtypes.length ? (
            <Field label={t("fields.subtype")} error={errors.subtype}>
              {(p) => (
                <Select
                  id={p.id}
                  aria-describedby={p.describedBy}
                  invalid={p.invalid}
                  value={form.subtype}
                  // Otro tipo de objeto mágico puede no tener ranura ni cargas: se vacían.
                  onChange={(e) => setForm((f) => ({ ...f, subtype: e.target.value, slot: "", charges: "" }))}
                >
                  <option value="">{t("none")}</option>
                  {cat.subtypes.map((c) => (
                    <option key={c} value={c}>{subtypeLabel(c)}</option>
                  ))}
                </Select>
              )}
            </Field>
          ) : (
            <div className="hidden sm:block" />
          )}
          {numberField("priceGp", { suffix: t("units.gp"), inputMode: "decimal" })}
          {numberField("weight", { suffix: t("units.pounds"), inputMode: "decimal" })}

          {weapon ? (
            <>
              {select("weaponHandling", schema.handling, (c) => label("handling", c))}
              {numberField("rangeFt", { suffix: t("units.feet") })}
              <Field label={t("fields.damageSmall")} error={errors.damageSmall} hint={t("damageHint")}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.damageSmall} onChange={(e) => set("damageSmall", e.target.value)} />}
              </Field>
              <Field label={t("fields.damageMedium")} error={errors.damageMedium} hint={t("damageHint")}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.damageMedium} onChange={(e) => set("damageMedium", e.target.value)} />}
              </Field>
              {numberField("critRange", { suffix: t("units.critRange") })}
              {numberField("critMult", { suffix: t("units.critMult") })}
              {tags("damageTypes", "damageType", schema.damageTypes)}
              {tags("weaponGroups", "weaponGroup", groupCodes)}
              {tags("properties", "property", propertyCodes)}
            </>
          ) : null}

          {armor ? (
            <>
              {select("armorType", cat.armorTypes ?? [], (c) => t(`armorTypes.${c}`))}
              {numberField("armorBonus")}
              {numberField("maxDex")}
              {numberField("armorCheckPenalty", { suffix: t("units.penalty") })}
              {numberField("spellFailure", { suffix: t("units.percent") })}
            </>
          ) : null}

          {magic ? (
            <>
              {choosesSlot ? select("slot", schema.slots, (c) => label("slot", c)) : null}
              {form.subtype === "ring" ? <p className="self-end pb-2 text-sm text-ink-soft">{t("ringSlot")}</p> : null}
              {numberField("casterLevel", { suffix: t("units.casterLevel") })}
              {maxCharges ? numberField("charges", { suffix: t("units.charges", { max: maxCharges }) }) : null}
              {select("auraSchool", schema.auraSchools, (c) => v("aura", c))}
              <p className="text-sm text-ink-soft sm:col-span-2">{t("magicHint")}</p>
            </>
          ) : null}
        </form>
      )}
    </Modal>
  );
}
