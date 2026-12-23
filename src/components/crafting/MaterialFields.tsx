"use client";

import { useTranslations } from "next-intl";
import {
  MATERIAL_ARMOR_CATEGORIES,
  MATERIAL_HANDLINGS,
  MATERIAL_KINDS,
  isDoubleWeapon,
  materialPerPound,
  materialTargetOf,
  needsComposition,
  type MaterialTarget,
  type MaterialErrors,
  type MaterialForm,
} from "@/lib/crafting/materialForm";
import type { CodexItem } from "@/types/codex";
import type { MaterialKind, MaterialOption } from "@/types/crafting";
import { Checkbox, Field, Input, Select } from "@/components/ui";
import { Radio } from "./CategoryStep";
import { RuleTag } from "./CraftResult";

/**
 * Elegir un material especial (R-MAT). Con un objeto de la biblioteca pide el material, la confirmación de qué está
 * hecho y, en un arma doble, si va en las dos cabezas; a mano pide también el tipo de objeto. Si el material se cobra
 * por libra para ese objeto (mithril o madera oscura en algo que no es armadura ni escudo), pide cuánto material
 * lleva: con un objeto de la biblioteca viene su peso y se puede bajar (un objeto con solo partes de metal).
 */
export function MaterialFields({ value, onChange, options, manual, item, errors, required, kind: fixedKind, className }: {
  value: MaterialForm;
  onChange: (patch: Partial<MaterialForm>) => void;
  options: MaterialOption[];
  manual: boolean;
  item: CodexItem | null;
  errors: MaterialErrors;
  /** En la categoría «Material especial» hay que elegir uno. */
  required?: boolean;
  /** El tipo de objeto ya se sabe (objeto mágico): no se pregunta. */
  kind?: MaterialKind;
  className?: string;
}) {
  const t = useTranslations("crafting.material");
  const te = useTranslations("crafting.errors");
  const err = (k: keyof MaterialForm) => (errors[k] ? te(errors[k]!) : null);
  const option = options.find((o) => o.code === value.code);
  const kind = fixedKind ?? value.kind;
  const doubleWeapon = manual ? kind === "DOUBLE_WEAPON" : isDoubleWeapon(item);
  const target: MaterialTarget | null = manual
    ? (kind ? { kind, handling: value.handling, armorCategory: value.armorCategory, heads: value.heads } : null)
    : item ? materialTargetOf(item, value.heads) : null;
  const perPound = materialPerPound(option, target);
  const itemWeight = !manual && item?.weight ? String(item.weight).replace(".", ",") : "";

  return (
    <fieldset className={`flex flex-col gap-4 rounded-[var(--radius-card)] border border-line p-4 ${className ?? ""}`}>
      <legend className="px-1 text-sm font-semibold text-ink">{t("legend")}</legend>
      <Field label={t("label")} hint={option ? (option.masterworkIncluded ? t("masterworkIncluded") : t("masterworkApart")) : t("hint")}
        error={err("code")} required={required}>
        {(p) => (
          <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={value.code}
            onChange={(e) => onChange({ code: e.target.value, composition: false, ...(manual ? {} : { weight: itemWeight }) })}>
            <option value="">{required ? t("choose") : t("none")}</option>
            {options.map((o) => <option key={o.code} value={o.code}>{o.name}</option>)}
          </Select>
        )}
      </Field>
      {option ? (
        <p className="-mt-2 text-xs text-ink-faint">
          {t("ruleOf", { name: option.name })}
          <RuleTag code={option.rule} />
        </p>
      ) : null}

      {needsComposition(option) ? (
        <div className="flex flex-col gap-1">
          <Checkbox label={option!.requiresText} description={t("compositionHint")} checked={value.composition}
            onChange={(e) => onChange({ composition: e.target.checked })} />
          {err("composition") ? <p className="text-sm text-blood">{err("composition")}</p> : null}
        </div>
      ) : null}

      {manual && value.code ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {fixedKind ? null : (
            <Field label={t("kind")} error={err("kind")} required>
              {(p) => (
                <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={value.kind}
                  onChange={(e) => onChange({ kind: e.target.value as MaterialForm["kind"] })}>
                  <option value="">{t("choose")}</option>
                  {MATERIAL_KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
                </Select>
              )}
            </Field>
          )}
          {kind === "WEAPON" ? (
            <Field label={t("handling")} info={t("handlingHint")}>
              {(p) => (
                <Select id={p.id} aria-describedby={p.describedBy} value={value.handling}
                  onChange={(e) => onChange({ handling: e.target.value as MaterialForm["handling"] })}>
                  <option value="">{t("unknown")}</option>
                  {MATERIAL_HANDLINGS.map((h) => <option key={h} value={h}>{t(`handlings.${h}`)}</option>)}
                </Select>
              )}
            </Field>
          ) : null}
          {kind === "ARMOR" ? (
            <Field label={t("armorCategory")}>
              {(p) => (
                <Select id={p.id} value={value.armorCategory}
                  onChange={(e) => onChange({ armorCategory: e.target.value as MaterialForm["armorCategory"] })}>
                  <option value="">{t("unknown")}</option>
                  {MATERIAL_ARMOR_CATEGORIES.map((c) => <option key={c} value={c}>{t(`armorCategories.${c}`)}</option>)}
                </Select>
              )}
            </Field>
          ) : null}
          {perPound ? (
            <Field label={t("weight")} info={t("weightHint")} error={err("weight")}>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={value.weight}
                onChange={(e) => onChange({ weight: e.target.value })} />}
            </Field>
          ) : null}
        </div>
      ) : null}

      {!manual && value.code && perPound ? (
        <Field className="max-w-xs" label={t("partWeight")} error={err("weight")}
          hint={item?.weight ? t("partWeightHint", { weight: itemWeight }) : t("partWeightHintNone")}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={value.weight}
            onChange={(e) => onChange({ weight: e.target.value })} />}
        </Field>
      ) : null}

      {value.code && doubleWeapon ? (
        <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
          <legend className="mb-2 text-sm text-ink-soft">{t("heads")}</legend>
          <Radio name="cabezas" value="BOTH" checked={value.heads === "BOTH"} onChange={() => onChange({ heads: "BOTH" })} label={t("headsBoth")} />
          <Radio name="cabezas" value="ONE" checked={value.heads === "ONE"} onChange={() => onChange({ heads: "ONE" })} label={t("headsOne")} />
        </fieldset>
      ) : null}
    </fieldset>
  );
}
