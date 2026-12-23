"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CraftOutcome, WizardDraft } from "@/types/craftingStandalone";
import { useLocale, useTranslations } from "next-intl";
import { useCraftingApi } from "@/lib/crafting/rulesetApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { formatFraction } from "@/lib/crafting/form";
import {
  EMPTY_EFFECT,
  EMPTY_MAGIC_FORM,
  EMPTY_STAFF_SPELL,
  HEIGHTEN,
  buildMagicRequest,
  effectFromLibrary,
  isAmmunition,
  isDoubleWeapon,
  legacyOtherPrereqs,
  magicSteps,
  materialKindOf,
  staffFromLibrary,
  abilityAllowed,
  validateMagicStep,
  weaponUseOf,
  type EffectDraft,
  type MagicCraftForm,
  type MagicErrors,
  type StaffSpellDraft,
} from "@/lib/crafting/magicForm";
import type { MagicCraftOptions, MagicCraftRequest, MagicCraftResult, MagicItemType, MagicPrerequisite, WeaponUse } from "@/types/crafting";
import type { CodexSpell } from "@/types/codex";
import { Alert, Button, Checkbox, ErrorState, Field, Input, LoadingState, Select, Stepper } from "@/components/ui";
import { CategoryStep, Radio, type CraftCategory } from "./CategoryStep";
import { RollD20Button } from "./RollD20Button";
import { ItemPicker } from "./ItemPicker";
import { MagicResult } from "./MagicResult";
import { MaterialFields } from "./MaterialFields";
import { SpellPicker } from "./SpellPicker";

/** Filas de la Tabla 15-29 que admiten cargas por día (R-MAG-26). */
const PER_DAY_ROWS = ["commandWord", "useActivated"];

/**
 * Asistente de objetos mágicos (libro básico, cap. 15). Cinco pasos: categoría, objeto, fabricante, condiciones y
 * resultado. El formulario del objeto cambia según cómo se calcula el precio del tipo elegido: fórmula de un
 * conjuro, bastón, bonificador efectivo (armas y armaduras) o efectos de la Tabla 15-29 (diseño propio o precio
 * publicado). Cada cambio pide una vista previa al servidor, que es el que calcula.
 * Con `repair` calcula reparar el objeto (pág. 460): mismo formulario del objeto, sin fabricante ni prisa.
 */
/**
 * `onUse`: en una campaña, el resultado ofrece pasar el pedido a una fabricación (Etapa 6).
 */
export function MagicWizard({ onCategory, repair = false, onUse, useLabel, initialDraft, resultActions }: {
  onCategory: (c: CraftCategory) => void;
  repair?: boolean;
  onUse?: (req: MagicCraftRequest) => void;
  useLabel?: string;
  /**
   * Sin campaña (Etapa 7): `initialDraft` abre el asistente con un borrador guardado (en el último paso antes del
   * resultado) y `resultActions` dibuja las acciones del resultado (guardar, compartir, exportar).
   */
  initialDraft?: WizardDraft | null;
  resultActions?: (outcome: CraftOutcome) => ReactNode;
}) {
  const t = useTranslations("crafting");
  const tm = useTranslations("crafting.magic");
  const locale = useLocale();
  const api = useCraftingApi();
  const options = useAsync(() => api.getMagicOptions("PF1E"), [api]);
  const initial = initialDraft && (initialDraft.wizard === "magic" || initialDraft.wizard === "repair")
    && initialDraft.wizard === (repair ? "repair" : "magic") ? initialDraft : null;
  const [form, setForm] = useState<MagicCraftForm>(() =>
    initial ? fromDraft(initial.form, repair) : { ...EMPTY_MAGIC_FORM, repair });
  const steps = magicSteps(repair);
  const [step, setStep] = useState(initial ? steps.length - 2 : 0);
  const [reached, setReached] = useState(initial ? steps.length - 2 : 0);
  const [errors, setErrors] = useState<MagicErrors>({});
  const [preview, setPreview] = useState<MagicCraftResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [result, setResult] = useState<MagicCraftResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [lastReq, setLastReq] = useState<MagicCraftRequest | null>(null);

  const typeInfo = options.data?.types.find((x) => x.key === form.type);

  const set = <K extends keyof MagicCraftForm>(key: K, value: MagicCraftForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const setEffect = (i: number, patch: Partial<EffectDraft>) => {
    setForm((f) => ({ ...f, effects: f.effects.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
    setErrors((e) => {
      const out = { ...e };
      for (const k of Object.keys(patch)) delete out[`effects.${i}.${k}`];
      return out;
    });
  };
  const setStaff = (i: number, patch: Partial<StaffSpellDraft>) => {
    setForm((f) => ({ ...f, staffSpells: f.staffSpells.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
    setErrors((e) => {
      const out = { ...e };
      for (const k of Object.keys(patch)) delete out[`staffSpells.${i}.${k}`];
      return out;
    });
  };

  // Vista previa mientras se completa el asistente.
  const materials = options.data?.materials;
  const effectRows = options.data?.effectRows;
  const spellRows = useMemo(() => (effectRows ?? []).filter((r) => r.mode === "SPELL").map((r) => r.key), [effectRows]);
  const previewReq = useMemo(
    () => JSON.stringify(buildMagicRequest(form, typeInfo, { preview: true, materials, spellRows })),
    [form, typeInfo, materials, spellRows],
  );
  useEffect(() => {
    const req = JSON.parse(previewReq);
    if (!req) {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      api.calculateMagic(req)
        .then((r) => !cancelled && (setPreview(r), setPreviewError(null)))
        .catch((err) => !cancelled && (setPreview(null), setPreviewError(getErrorMessage(err))));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [previewReq, locale, api]);

  const stepKey = steps[step];
  const goTo = (i: number) => {
    setStep(i);
    setReached((r) => Math.max(r, i));
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const next = async () => {
    const e = validateMagicStep(stepKey, form, typeInfo, materials, spellRows);
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    if (steps[step + 1] === "result") {
      const req = buildMagicRequest(form, typeInfo, {
        materials, spellRows, prerequisites: preview?.prerequisites?.map((p) => p.key),
      });
      if (!req) return;
      setCalculating(true);
      setCalcError(null);
      try {
        setResult(await api.calculateMagic(req));
        setLastReq(req);
        goTo(step + 1);
      } catch (err) {
        setCalcError(getErrorMessage(err));
      } finally {
        setCalculating(false);
      }
      return;
    }
    goTo(step + 1);
  };

  const restart = () => {
    setForm({ ...EMPTY_MAGIC_FORM, repair });
    setResult(null);
    setPreview(null);
    setErrors({});
    setReached(0);
    goTo(0);
  };

  if (options.loading) return <LoadingState />;
  if (options.error || !options.data) return <ErrorState message={options.error ?? ""} onRetry={options.reload} />;
  const opts = options.data;
  const err = (k: string) => (errors[k] ? tm(`errors.${errors[k]}`) : null);

  return (
    <div className="flex flex-col gap-6">
      <Stepper
        label={t("stepsLabel")}
        steps={steps.map((k) => ({ key: k, label: t(`steps.${k}`) }))}
        current={step}
        reached={reached}
        onSelect={goTo}
      />

      {opts.conflicts.length > 0 ? <Alert tone="warning">{t("conflicts", { list: opts.conflicts.join("; ") })}</Alert> : null}

      <section aria-labelledby="fabricacion-paso" className="flex flex-col gap-5">
        <h2 id="fabricacion-paso" ref={headingRef} tabIndex={-1} className="font-display text-xl font-bold focus:outline-none">
          {t(`steps.${stepKey}`)}
        </h2>

        {stepKey === "category" ? (
          <CategoryStep value={repair ? "repair" : "magic"} onChange={(c) => c !== (repair ? "repair" : "magic") && onCategory(c)} />
        ) : null}

        {stepKey === "item" ? (
          <div className="flex flex-col gap-5">
            {repair ? <Alert tone="info">{tm("repairIntro")}</Alert> : null}
            <Field label={tm("type")} info={t("info.magicType")} hint={typeInfo ? tm("typeHint", { feat: typeInfo.featLabel, cl: typeInfo.featCl, pricing: typeInfo.pricingLabel }) : undefined}
              error={err("type")} required className="max-w-md">
              {(p) => (
                <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.type}
                  onChange={(e) => { set("type", e.target.value as MagicItemType | ""); set("abilityIds", []); set("secondAbilityIds", []); set("baseItem", null); set("publishedItem", null); }}>
                  <option value="">{t("choose")}</option>
                  {opts.types.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                </Select>
              )}
            </Field>

            {typeInfo?.form === "SPELL" ? <SpellFields form={form} set={set} err={err} opts={opts} locale={locale} /> : null}
            {typeInfo?.form === "STAFF" ? (
              <StaffFields form={form} set={set} setStaff={setStaff} err={err} max={opts.maxEffects} minCl={typeInfo.minCasterLevel} opts={opts} locale={locale} />
            ) : null}
            {typeInfo?.form === "ENHANCEMENT" ? <EnhancementFields form={form} set={set} err={err} opts={opts} locale={locale} errors={errors} /> : null}
            {typeInfo?.form === "EFFECTS" ? (
              <EffectsFields form={form} set={set} setEffect={setEffect} err={err} opts={opts} locale={locale} slotted={typeInfo.slotted} />
            ) : null}

            {typeInfo && !repair ? (
              <div className="flex flex-col gap-3">
                <Checkbox label={tm("upgrade")} description={tm("upgradeHint")} checked={form.upgrade} onChange={(e) => set("upgrade", e.target.checked)} />
                {form.upgrade ? (
                  <Field label={tm("upgradeFrom")} info={tm("upgradeFromHint")} error={err("upgradeFromGp")} required className="max-w-xs">
                    {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={form.upgradeFromGp} onChange={(e) => set("upgradeFromGp", e.target.value)} />}
                  </Field>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {stepKey === "crafter" ? (
          <div className="flex flex-col gap-4">
            <Checkbox label={tm("withCrafter")} description={tm("withCrafterHint")} checked={form.withCrafter} onChange={(e) => set("withCrafter", e.target.checked)} />
            {form.withCrafter ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tm("crafterCl")} error={err("crafterCl")} required>
                  {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.crafterCl} onChange={(e) => set("crafterCl", e.target.value)} />}
                </Field>
                <Field label={tm("skillBonus", { skills: typeInfo?.skills.map((s) => s.label).join(", ") ?? "" })} info={tm("skillBonusHint")} error={err("skillBonus")} required>
                  {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.skillBonus} onChange={(e) => set("skillBonus", e.target.value)} />}
                </Field>
                <Checkbox label={tm("hasFeat", { feat: typeInfo?.featLabel ?? "" })} checked={form.hasFeat} onChange={(e) => set("hasFeat", e.target.checked)} />
                <Checkbox label={tm("hasSpell")} description={tm("hasSpellHint")} checked={form.hasSpell} onChange={(e) => set("hasSpell", e.target.checked)} />
                {form.metamagic.length > 0 && typeInfo?.form === "SPELL" ? (
                  <Checkbox label={tm("hasMetamagic")} description={tm("hasMetamagicHint")} checked={form.hasMetamagic} onChange={(e) => set("hasMetamagic", e.target.checked)} />
                ) : null}
                <PrereqFields form={form} set={set} book={preview?.prerequisites ?? []} />
              </div>
            ) : (
              <p className="text-sm text-ink-faint">{tm("noCrafter")}</p>
            )}
          </div>
        ) : null}

        {stepKey === "conditions" ? (
          <div className="flex flex-col gap-5">
            {!repair ? <Checkbox label={tm("rush")} description={tm("rushHint")} checked={form.rush} onChange={(e) => set("rush", e.target.checked)} /> : null}
            <Checkbox label={tm("adventuring")} description={tm("adventuringHint")} checked={form.adventuring} onChange={(e) => set("adventuring", e.target.checked)} />
            <Checkbox label={tm("distracted")} description={tm("distractedHint")} checked={form.distracted} onChange={(e) => set("distracted", e.target.checked)} />
            {form.withCrafter && !repair ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-semibold text-ink">{t("conditions.roll")}</legend>
                {opts.takeTen ? (
                  <Radio name="tirada-magica" value="take10" checked={form.rollMode === "take10"} onChange={() => set("rollMode", "take10")} label={t("conditions.take10")} hint={t("conditions.take10Hint")} />
                ) : null}
                <Radio name="tirada-magica" value="roll" checked={form.rollMode === "roll" || !opts.takeTen} onChange={() => set("rollMode", "roll")} label={t("conditions.rollValue")} />
                {form.rollMode === "roll" || !opts.takeTen ? (
                  <Field label={t("conditions.d20")} error={err("d20")} className="max-w-[12rem]">
                    {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.d20} onChange={(e) => { set("d20", e.target.value); set("rollMode", "roll"); }} />}
                  </Field>
                ) : null}
                <RollD20Button onRolled={(n) => { set("d20", String(n)); set("rollMode", "roll"); }} />
              </fieldset>
            ) : null}
          </div>
        ) : null}

        {stepKey === "result" && result ? <MagicResult result={result} /> : null}
      </section>

      {stepKey === "result" && resultActions && lastReq
        ? resultActions({
          kind: "MAGIC",
          request: lastReq,
          draft: { wizard: repair ? "repair" : "magic", form },
          suggestedName: result?.item?.name ?? null,
          rules: result?.rules ?? [],
        })
        : null}

      {stepKey !== "result" && stepKey !== "category" ? (
        <aside aria-label={t("preview.label")} aria-live="polite" className="rounded-[var(--radius-card)] border border-line bg-vellum p-4 text-sm">
          {preview?.repair ? (
            <dl className="flex flex-wrap gap-x-6 gap-y-1">
              <div><dt className="inline text-ink-faint">{tm("preview.repairCost")} </dt><dd className="inline font-semibold">{preview.repair.costCharge.text}</dd></div>
              {preview.repair.days ? <div><dt className="inline text-ink-faint">{tm("preview.days")} </dt><dd className="inline font-semibold">{formatFraction(preview.repair.days.num, preview.repair.days.den, locale)}</dd></div> : null}
              <div><dt className="inline text-ink-faint">{tm("preview.creationCost")} </dt><dd className="inline font-semibold">{preview.creationCostCharge.text}</dd></div>
            </dl>
          ) : preview ? (
            <dl className="flex flex-wrap gap-x-6 gap-y-1">
              <div><dt className="inline text-ink-faint">{t("preview.price")} </dt><dd className="inline font-semibold">{preview.marketPrice.text}</dd></div>
              <div><dt className="inline text-ink-faint">{tm("preview.cost")} </dt><dd className="inline font-semibold">{preview.creationCostCharge.text}</dd></div>
              <div><dt className="inline text-ink-faint">{t("preview.dc")} </dt><dd className="inline font-semibold">{preview.dc}</dd></div>
              {preview.days ? <div><dt className="inline text-ink-faint">{tm("preview.days")} </dt><dd className="inline font-semibold">{formatFraction(preview.days.num, preview.days.den, locale)}</dd></div> : null}
              <div><dt className="inline text-ink-faint">{tm("preview.pricing")} </dt><dd className="inline font-semibold">{preview.pricingLabel}</dd></div>
            </dl>
          ) : previewError ? (
            <p className="text-ink-soft">{previewError}</p>
          ) : (
            <p className="text-ink-faint">{t("preview.empty")}</p>
          )}
        </aside>
      ) : null}

      {calcError ? <Alert tone="error">{calcError}</Alert> : null}

      <div className="flex flex-wrap gap-3">
        {step > 0 ? <Button variant="secondary" onClick={() => goTo(step - 1)}>{t("back")}</Button> : null}
        {stepKey === "result" && onUse && lastReq ? (
          <Button onClick={() => onUse(lastReq)} icon="hammer">{useLabel}</Button>
        ) : null}
        {stepKey === "result" ? (
          <Button variant={onUse ? "secondary" : "primary"} onClick={restart} icon="refresh">{t("restart")}</Button>
        ) : (
          <Button onClick={next} loading={calculating}>{steps[step + 1] === "result" ? t("calculate") : t("next")}</Button>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ partes del paso "objeto"

type SetFn = <K extends keyof MagicCraftForm>(key: K, value: MagicCraftForm[K]) => void;
type ErrFn = (k: string) => string | null;

function CasterLevelField({ form, set, err, hint, required }: { form: MagicCraftForm; set: SetFn; err: ErrFn; hint: string; required?: boolean }) {
  const t = useTranslations("crafting");
  const tm = useTranslations("crafting.magic");
  return (
    <Field label={tm("casterLevel")} info={t("info.casterLevel")} hint={hint} error={err("casterLevel")} required={required}>
      {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.casterLevel} onChange={(e) => set("casterLevel", e.target.value)} />}
    </Field>
  );
}

function SpellFields({ form, set, err, opts, locale }: { form: MagicCraftForm; set: SetFn; err: ErrFn; opts: MagicCraftOptions; locale: string }) {
  const t = useTranslations("crafting");
  const tm = useTranslations("crafting.magic");
  const type = opts.types.find((x) => x.key === form.type);
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-2 text-sm text-ink-soft">{tm("spellSourceLegend")}</legend>
        <Radio name="conjuro-origen" value="library" checked={form.spellSource === "library"} onChange={() => set("spellSource", "library")} label={tm("spellLibrary")} />
        <Radio name="conjuro-origen" value="manual" checked={form.spellSource === "manual"} onChange={() => set("spellSource", "manual")} label={tm("spellManual")} />
      </fieldset>
      {form.spellSource === "library" ? (
        <>
          <SpellPicker value={form.spell} locale={locale} onChange={(s) => set("spell", s)} />
          {err("spell") ? <p className="text-sm text-blood">{err("spell")}</p> : null}
        </>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {form.spellSource === "manual" ? (
          <Field label={tm("spellLevel")} info={t("info.spellLevel")} hint={type?.maxSpellLevel !== null && type?.maxSpellLevel !== undefined ? tm("spellLevelMax", { n: type.maxSpellLevel }) : undefined} error={err("spellLevel")} required>
            {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.spellLevel} onChange={(e) => set("spellLevel", e.target.value)} />}
          </Field>
        ) : null}
        <Field label={tm("spellClass")} info={tm("spellClassHint")}>
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} value={form.spellClass} onChange={(e) => set("spellClass", e.target.value)}>
              <option value="">{form.spellSource === "library" ? tm("spellClassLowest") : t("choose")}</option>
              {opts.spellClasses.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </Select>
          )}
        </Field>
        <CasterLevelField form={form} set={set} err={err} hint={tm("casterLevelSpellHint")} />
        <Field label={tm("componentGp")} info={tm("componentGpHint")} error={err("componentGp")}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={form.componentGp} onChange={(e) => set("componentGp", e.target.value)} />}
        </Field>
        {form.spellSource === "manual" && type?.notPersonal ? (
          <Checkbox className="sm:col-span-2" label={tm("personal")} checked={form.personal} onChange={(e) => set("personal", e.target.checked)} />
        ) : null}
      </div>
      {opts.metamagic.length > 0 ? <MetamagicFields form={form} set={set} err={err} opts={opts} /> : null}
    </div>
  );
}

/** Dotes metamágicas (D-12): cada una sube el espacio del conjuro; Intensificar fija el nivel. */
function MetamagicFields({ form, set, err, opts }: { form: MagicCraftForm; set: SetFn; err: ErrFn; opts: MagicCraftOptions }) {
  const t = useTranslations("crafting");
  const tm = useTranslations("crafting.magic");
  const toggle = (key: string, on: boolean) => {
    set("metamagic", on ? [...form.metamagic, key] : form.metamagic.filter((x) => x !== key));
    if (key === HEIGHTEN && !on) set("heightenTo", "");
  };
  const max = opts.maxMetamagicLevel ?? 9;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold text-ink">{tm("metamagic")}</legend>
      <p className="text-sm text-ink-faint">{tm("metamagicHint")}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {opts.metamagic.map((m) => (
          <Checkbox key={m.key} checked={form.metamagic.includes(m.key)} onChange={(e) => toggle(m.key, e.target.checked)}
            label={m.adjust !== null ? tm("metamagicAdjust", { name: m.label, n: m.adjust }) : tm("metamagicHeighten", { name: m.label })} />
        ))}
      </div>
      {form.metamagic.includes(HEIGHTEN) ? (
        <Field label={tm("heightenTo")} hint={tm("heightenToHint")} error={err("heightenTo")} required className="max-w-xs">
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.heightenTo} onChange={(e) => set("heightenTo", e.target.value)}>
              <option value="">{t("choose")}</option>
              {Array.from({ length: max }, (_, i) => i + 1).map((n) => <option key={n} value={String(n)}>{n}</option>)}
            </Select>
          )}
        </Field>
      ) : null}
    </fieldset>
  );
}

/** Un borrador guardado antes de la Etapa B trae la cantidad de requisitos que faltan en vez de las filas. */
function fromDraft(saved: MagicCraftForm, repair: boolean): MagicCraftForm {
  const legacy = saved as MagicCraftForm & { missingPrereqs?: string };
  const out: MagicCraftForm = { ...EMPTY_MAGIC_FORM, ...saved, repair };
  if (!Array.isArray(legacy.otherPrereqs)) out.otherPrereqs = legacyOtherPrereqs(legacy.missingPrereqs);
  if (!Array.isArray(legacy.metPrereqs)) out.metPrereqs = [];
  return out;
}

/** Requisitos del libro (casillas) y otros requisitos con nombre; lo que queda sin marcar suma +5 a la CD cada uno. */
function PrereqFields({ form, set, book }: { form: MagicCraftForm; set: SetFn; book: MagicPrerequisite[] }) {
  const tm = useTranslations("crafting.magic");
  const toggle = (key: string, met: boolean) =>
    set("metPrereqs", met ? [...form.metPrereqs.filter((k) => k !== key), key] : form.metPrereqs.filter((k) => k !== key));
  const setOther = (i: number, patch: Partial<MagicCraftForm["otherPrereqs"][number]>) =>
    set("otherPrereqs", form.otherPrereqs.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  return (
    <div className="flex flex-col gap-4 sm:col-span-2">
      {book.length > 0 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold text-ink">{tm("bookPrereqs")}</legend>
          <p className="text-sm text-ink-faint">{tm("bookPrereqsHint")}</p>
          {book.map((p) => (
            <Checkbox key={p.key} label={tm("prereqMet", { text: p.text })} checked={form.metPrereqs.includes(p.key)}
              onChange={(e) => toggle(p.key, e.target.checked)} />
          ))}
        </fieldset>
      ) : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-ink">{tm("otherPrereqs")}</legend>
        <p className="text-sm text-ink-faint">{tm("otherPrereqsHint")}</p>
        {form.otherPrereqs.map((o, i) => (
          <div key={i} role="group" aria-label={`${tm("otherPrereqs")}: ${o.name || i + 1}`}
            className="grid items-end gap-3 sm:grid-cols-[2fr_auto_auto]">
            <Field label={tm("otherPrereqName", { n: i + 1 })}>
              {(p) => <Input id={p.id} value={o.name} onChange={(e) => setOther(i, { name: e.target.value })} />}
            </Field>
            <Checkbox className="mb-2" label={tm("otherPrereqMet")} checked={o.met} onChange={(e) => setOther(i, { met: e.target.checked })} />
            <Button variant="secondary" size="sm" className="mb-1"
              onClick={() => set("otherPrereqs", form.otherPrereqs.filter((_, j) => j !== i))}>
              {tm("remove")}
            </Button>
          </div>
        ))}
        {form.otherPrereqs.length < 20 ? (
          <Button variant="secondary" size="sm" className="self-start" icon="plus"
            onClick={() => set("otherPrereqs", [...form.otherPrereqs, { name: "", met: false }])}>
            {tm("addOtherPrereq")}
          </Button>
        ) : null}
      </fieldset>
    </div>
  );
}

/** Niveles del conjuro en las clases que admite el asistente; con una clase elegida, solo el de esa. */
function staffLevelText(spell: CodexSpell, spellClass: string, opts: MagicCraftOptions,
                        tm: ReturnType<typeof useTranslations>): string | null {
  const known = new Map(opts.spellClasses.map((c) => [c.key, c.label]));
  const levels = spell.levels.filter((l) => l.kind === "CLASS" && known.has(l.code));
  if (spellClass) {
    const l = levels.find((x) => x.code === spellClass);
    return l ? tm("staffSpellLevel", { level: l.level }) : null;
  }
  if (levels.length === 0) return null;
  return tm("staffSpellLevels", { levels: levels.map((l) => `${known.get(l.code)} ${l.level}`).join(", ") });
}

function StaffFields({ form, set, setStaff, err, max, minCl, opts, locale }: {
  form: MagicCraftForm; set: SetFn; setStaff: (i: number, patch: Partial<StaffSpellDraft>) => void; err: ErrFn; max: number;
  minCl: number | null; opts: MagicCraftOptions; locale: string;
}) {
  const tm = useTranslations("crafting.magic");
  return (
    <div className="flex flex-col gap-4">
      <CasterLevelField form={form} set={set} err={err} hint={tm("staffClHint", { n: minCl ?? 8 })} />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold text-ink">{tm("staffSpells")}</legend>
        {err("staffSpells") ? <p className="text-sm text-blood">{err("staffSpells")}</p> : null}
        {form.staffSpells.map((s, i) => {
          const lib = staffFromLibrary(s);
          const classes = s.spell ? s.spell.levels.filter((l) => l.kind === "CLASS"
            && opts.spellClasses.some((c) => c.key === l.code)) : [];
          const level = s.spell ? staffLevelText(s.spell, s.spellClass ?? "", opts, tm) : null;
          return (
            <div key={i} className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-line p-3">
              <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
                <legend className="mb-2 text-sm text-ink-soft">{tm("staffSpellSource", { n: i + 1 })}</legend>
                <Radio name={`baston-${i}-origen`} value="library" checked={lib} onChange={() => setStaff(i, { source: "library" })} label={tm("staffSpellLibrary")} />
                <Radio name={`baston-${i}-origen`} value="manual" checked={!lib} onChange={() => setStaff(i, { source: "manual", spell: null, spellClass: "" })} label={tm("staffSpellManual")} />
              </fieldset>
              {lib ? (
                <div className="flex flex-col gap-3">
                  <SpellPicker value={s.spell ?? null} locale={locale} onChange={(sp) => setStaff(i, { spell: sp, spellClass: "" })} />
                  {err(`staffSpells.${i}.spell`) ? <p className="text-sm text-blood">{err(`staffSpells.${i}.spell`)}</p> : null}
                  {s.spell ? (
                    <div className="grid items-end gap-3 sm:grid-cols-2">
                      <Field label={tm("staffSpellClass", { n: i + 1 })}>
                        {(p) => (
                          <Select id={p.id} value={s.spellClass ?? ""} onChange={(e) => setStaff(i, { spellClass: e.target.value })}>
                            <option value="">{tm("spellClassLowest")}</option>
                            {classes.map((c) => <option key={c.code} value={c.code}>{opts.spellClasses.find((x) => x.key === c.code)?.label ?? c.name}</option>)}
                          </Select>
                        )}
                      </Field>
                      {level ? <p className="mb-2 text-sm text-ink-soft">{level}</p> : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
              <div className="grid items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                {!lib ? (
                  <Field label={tm("staffSpellName", { n: i + 1 })}>
                    {(p) => <Input id={p.id} value={s.name} onChange={(e) => setStaff(i, { name: e.target.value })} />}
                  </Field>
                ) : null}
                {!lib ? (
                  <Field label={tm("spellLevel")} error={err(`staffSpells.${i}.level`)} required>
                    {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={s.level} onChange={(e) => setStaff(i, { level: e.target.value })} />}
                  </Field>
                ) : null}
                <Field label={tm("chargesPerUse")} error={err(`staffSpells.${i}.chargesPerUse`)}>
                  {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={s.chargesPerUse} onChange={(e) => setStaff(i, { chargesPerUse: e.target.value })} />}
                </Field>
                <Field label={tm("componentGp")} error={err(`staffSpells.${i}.componentGp`)}>
                  {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={s.componentGp} onChange={(e) => setStaff(i, { componentGp: e.target.value })} />}
                </Field>
                <Button variant="secondary" size="sm" className="mb-1" disabled={form.staffSpells.length === 1}
                  onClick={() => set("staffSpells", form.staffSpells.filter((_, j) => j !== i))}>
                  {tm("remove")}
                </Button>
              </div>
            </div>
          );
        })}
        {form.staffSpells.length < max ? (
          <Button variant="secondary" size="sm" className="self-start" icon="plus" onClick={() => set("staffSpells", [...form.staffSpells, { ...EMPTY_STAFF_SPELL }])}>
            {tm("addStaffSpell")}
          </Button>
        ) : null}
      </fieldset>
    </div>
  );
}

function EnhancementFields({ form, set, err, opts, locale, errors }: {
  form: MagicCraftForm; set: SetFn; err: ErrFn; opts: MagicCraftOptions; locale: string; errors: MagicErrors;
}) {
  const t = useTranslations("crafting");
  const tm = useTranslations("crafting.magic");
  const weapon = form.type === "WEAPON";
  const ammo = weapon && isAmmunition(form);
  const double = weapon && isDoubleWeapon(form);
  const manual = form.baseSource === "manual";
  const use = weaponUseOf(form);
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-2 text-sm text-ink-soft">{tm("baseLegend")}</legend>
        <Radio name="base-origen" value="library" checked={form.baseSource === "library"} onChange={() => set("baseSource", "library")} label={t("item.library")} />
        <Radio name="base-origen" value="manual" checked={manual} onChange={() => set("baseSource", "manual")} label={tm("baseManual")} />
      </fieldset>
      {form.baseSource === "library" ? (
        <ItemPicker value={form.baseItem} locale={locale} categories={[form.type]} label={tm("baseSearch")} onChange={(item) => set("baseItem", item)} />
      ) : (
        <Field label={ammo ? tm("ammoUnitGp") : tm("baseItemGp")} info={ammo ? tm("ammoUnitGpHint") : tm("baseItemGpHint")} error={err("baseItem")} required className="max-w-xs">
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={form.baseItemGp} onChange={(e) => set("baseItemGp", e.target.value)} />}
        </Field>
      )}
      {form.baseSource === "library" && err("baseItem") ? <p className="text-sm text-blood">{err("baseItem")}</p> : null}
      {weapon && manual ? (
        <div className="flex flex-col gap-2">
          {opts.ammunitionBatch !== null ? (
            <Checkbox label={tm("ammunition")} description={tm("ammunitionHint", { n: opts.ammunitionBatch })} checked={form.ammunition}
              onChange={(e) => { set("ammunition", e.target.checked); if (e.target.checked) set("doubleWeapon", false); }} />
          ) : null}
          {opts.doubleWeapon ? (
            <Checkbox label={tm("doubleWeapon")} description={tm("doubleWeaponHint")} checked={form.doubleWeapon}
              onChange={(e) => { set("doubleWeapon", e.target.checked); if (e.target.checked) set("ammunition", false); }} />
          ) : null}
          {!form.ammunition && !form.doubleWeapon ? (
            <Field label={tm("weaponRange")} info={tm("weaponRangeHint")} className="max-w-xs">
              {(p) => (
                <Select id={p.id} aria-describedby={p.describedBy} value={form.weaponRange}
                  onChange={(e) => set("weaponRange", e.target.value as MagicCraftForm["weaponRange"])}>
                  <option value="">{tm("weaponRangeUnknown")}</option>
                  <option value="MELEE">{tm("weaponRangeMelee")}</option>
                  <option value="RANGED">{tm("weaponRangeRanged")}</option>
                </Select>
              )}
            </Field>
          ) : null}
        </div>
      ) : null}
      {weapon && !manual && ammo && opts.ammunitionBatch !== null ? <Alert tone="info">{tm("ammunitionDetected", { n: opts.ammunitionBatch })}</Alert> : null}
      {weapon && !manual && double ? <Alert tone="info">{tm("doubleWeaponDetected")}</Alert> : null}

      <EndFields legend={double ? tm("end", { n: 1 }) : null} enhancement={form.enhancement} abilityIds={form.abilityIds}
        onEnhancement={(v) => set("enhancement", v)} onAbilities={(v) => set("abilityIds", v)} error={err("enhancement")} opts={opts} type={form.type} idPrefix="extremo-1" use={use} />
      {double ? (
        <EndFields legend={tm("end", { n: 2 })} enhancement={form.secondEnhancement} abilityIds={form.secondAbilityIds}
          onEnhancement={(v) => set("secondEnhancement", v)} onAbilities={(v) => set("secondAbilityIds", v)} error={err("secondEnhancement")} opts={opts} type={form.type} idPrefix="extremo-2" use={use} />
      ) : null}
      {!form.repair && opts.materials.length > 0 ? (
        <MaterialFields value={form.material} onChange={(patch) => set("material", { ...form.material, ...patch })}
          options={opts.materials} manual={manual} item={form.baseItem} kind={materialKindOf(form)}
          errors={Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith("material.")).map(([k, v]) => [k.slice(9), v]))} />
      ) : null}
    </div>
  );
}

/** Mejora y aptitudes de un arma, armadura o escudo; en un arma doble, de cada extremo. */
function EndFields({ legend, enhancement, abilityIds, onEnhancement, onAbilities, error, opts, type, idPrefix, use }: {
  legend: string | null; enhancement: string; abilityIds: number[]; onEnhancement: (v: string) => void; onAbilities: (v: number[]) => void;
  error: string | null; opts: MagicCraftOptions; type: MagicCraftForm["type"]; idPrefix: string; use: WeaponUse | null;
}) {
  const tm = useTranslations("crafting.magic");
  const all = opts.abilities[type as "WEAPON" | "ARMOR" | "SHIELD"] ?? [];
  const abilities = all.filter((a) => abilityAllowed(a, use));
  // Si cambia el arma, se descartan las elegidas que ya no corresponden (R-MAG-39).
  const stale = abilityIds.filter((id) => !abilities.some((a) => a.id === id));
  useEffect(() => {
    if (stale.length > 0) onAbilities(abilityIds.filter((id) => !stale.includes(id)));
  }, [stale.join(","), abilityIds, onAbilities]); // eslint-disable-line react-hooks/exhaustive-deps
  const unknown = type === "WEAPON" && use === null && all.some((a) => a.uses);
  const toggle = (id: number, on: boolean) => onAbilities(on ? [...abilityIds, id] : abilityIds.filter((x) => x !== id));
  const body = (
    <>
      <Field label={tm("enhancement")} info={tm("enhancementInfo")} hint={tm("enhancementHint", { max: opts.maxEnhancement, effective: opts.maxEffective })} error={error} className="max-w-xs">
        {(p) => (
          <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={enhancement} onChange={(e) => onEnhancement(e.target.value)}>
            {Array.from({ length: opts.maxEnhancement + 1 }, (_, n) => <option key={n} value={String(n)}>+{n}</option>)}
          </Select>
        )}
      </Field>
      {abilities.length > 0 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-ink">{tm("abilities")}</legend>
          <p className="text-sm text-ink-faint">{tm("abilitiesHint")}</p>
          {unknown ? <Alert tone="warning">{tm("weaponUseUnknown")}</Alert> : null}
          {type === "WEAPON" && use ? <p className="text-sm text-ink-faint">{tm(use === "MELEE" ? "abilitiesMelee" : "abilitiesRanged")}</p> : null}
          <div className="grid gap-2 sm:grid-cols-2">
            {abilities.map((a) => (
              <Checkbox key={`${idPrefix}-${a.id}`} checked={abilityIds.includes(a.id)} onChange={(e) => toggle(a.id, e.target.checked)}
                label={a.bonus !== null ? tm("abilityBonus", { name: a.name, n: a.bonus }) : tm("abilityPrice", { name: a.name, price: a.price?.text ?? "" })}
                description={a.casterLevel !== null ? tm("abilityCl", { n: a.casterLevel }) : undefined} />
            ))}
          </div>
        </fieldset>
      ) : null}
    </>
  );
  if (!legend) return <div className="flex flex-col gap-4">{body}</div>;
  return (
    <fieldset className="flex flex-col gap-4 rounded-[var(--radius-control)] border border-line p-3">
      <legend className="px-1 text-sm font-semibold text-ink">{legend}</legend>
      {body}
    </fieldset>
  );
}

function EffectsFields({ form, set, setEffect, err, opts, locale, slotted }: {
  form: MagicCraftForm; set: SetFn; setEffect: (i: number, patch: Partial<EffectDraft>) => void; err: ErrFn;
  opts: MagicCraftOptions; locale: string; slotted: boolean | null;
}) {
  const t = useTranslations("crafting");
  const tm = useTranslations("crafting.magic");
  const isSlotless = slotted === false || (slotted === null && form.slotted === "no");
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-2 text-sm text-ink-soft">{tm("effectsModeLegend")}</legend>
        <Radio name="modo-efectos" value="design" checked={form.effectsMode === "design"} onChange={() => set("effectsMode", "design")} label={tm("design")} hint={tm("designHint")} />
        <Radio name="modo-efectos" value="published" checked={form.effectsMode === "published"} onChange={() => set("effectsMode", "published")} label={tm("published")} hint={tm("publishedHint")} />
      </fieldset>

      {form.effectsMode === "published" ? (
        <div className="flex flex-col gap-4">
          {form.type === "WONDROUS" ? (
            <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
              <legend className="sr-only">{tm("publishedSourceLegend")}</legend>
              <Radio name="publicado-origen" value="library" checked={form.publishedSource === "library"} onChange={() => set("publishedSource", "library")} label={t("item.library")} />
              <Radio name="publicado-origen" value="manual" checked={form.publishedSource === "manual"} onChange={() => set("publishedSource", "manual")} label={tm("publishedManual")} />
            </fieldset>
          ) : null}
          {form.type === "WONDROUS" && form.publishedSource === "library" ? (
            <ItemPicker value={form.publishedItem} locale={locale} categories={["MAGIC"]} subtype="wondrous" label={tm("publishedSearch")} onChange={(item) => set("publishedItem", item)} />
          ) : (
            <Field label={tm("publishedGp")} error={err("published")} required className="max-w-xs">
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={form.publishedGp} onChange={(e) => { set("publishedGp", e.target.value); set("publishedSource", "manual"); }} />}
            </Field>
          )}
          {form.type === "WONDROUS" && form.publishedSource === "library" && err("published") ? <p className="text-sm text-blood">{err("published")}</p> : null}
          <CasterLevelField form={form} set={set} err={err} hint={tm("casterLevelPublishedHint")} required={!(form.publishedSource === "library" && form.publishedItem)} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {slotted === null ? (
            <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
              <legend className="mb-2 text-sm font-semibold text-ink">{tm("slotted")}</legend>
              <Radio name="espacio" value="yes" checked={form.slotted === "yes"} onChange={() => set("slotted", "yes")} label={tm("slottedYes")} />
              <Radio name="espacio" value="no" checked={form.slotted === "no"} onChange={() => set("slotted", "no")} label={tm("slottedNo")} hint={tm("slottedNoHint")} />
              {err("slotted") ? <p className="w-full text-sm text-blood">{err("slotted")}</p> : null}
            </fieldset>
          ) : null}
          <CasterLevelField form={form} set={set} err={err} hint={tm("casterLevelDesignHint")} required />
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold text-ink">{tm("effects")}</legend>
            {err("effects") ? <p className="text-sm text-blood">{err("effects")}</p> : null}
            {form.effects.map((x, i) => {
              const row = opts.effectRows.find((r) => r.key === x.row);
              const spell = row?.mode === "SPELL";
              const lib = spell && effectFromLibrary(x);
              const valueLabel = !row ? tm("value") : tm(`valueLabel.${row.mode}`);
              const classes = lib && x.spell ? x.spell.levels.filter((l) => l.kind === "CLASS"
                && opts.spellClasses.some((c) => c.key === l.code)) : [];
              const level = lib && x.spell ? staffLevelText(x.spell, x.spellClass ?? "", opts, tm) : null;
              return (
                <div key={i} className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-line p-3">
                  <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
                    <Field label={tm("effectRow", { n: i + 1 })} info={t("info.effectRow")} error={err(`effects.${i}.row`)} required>
                      {(p) => (
                        <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={x.row} onChange={(e) => setEffect(i, { row: e.target.value, chargesPerDay: "", duration: "", casterLevel: "" })}>
                          <option value="">{t("choose")}</option>
                          {opts.effectRows.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                        </Select>
                      )}
                    </Field>
                    {!lib ? (
                      <Field label={valueLabel} info={row ? t(`info.effectValue.${row.mode}`) : undefined} hint={row?.min ? tm("valueMin", { n: row.min }) : undefined} error={err(`effects.${i}.value`)} required>
                        {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={x.value} onChange={(e) => setEffect(i, { value: e.target.value })} />}
                      </Field>
                    ) : null}
                  </div>
                  {spell ? (
                    <div className="flex flex-col gap-3">
                      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
                        <legend className="mb-2 text-sm text-ink-soft">{tm("effectSpellSource", { n: i + 1 })}</legend>
                        <Radio name={`efecto-${i}-origen`} value="library" checked={lib} onChange={() => setEffect(i, { source: "library" })} label={tm("staffSpellLibrary")} />
                        <Radio name={`efecto-${i}-origen`} value="manual" checked={!lib} onChange={() => setEffect(i, { source: "manual", spell: null, spellClass: "" })} label={tm("staffSpellManual")} />
                      </fieldset>
                      {lib ? (
                        <>
                          <SpellPicker value={x.spell ?? null} locale={locale} onChange={(sp) => setEffect(i, { spell: sp, spellClass: "" })} />
                          {err(`effects.${i}.spell`) ? <p className="text-sm text-blood">{err(`effects.${i}.spell`)}</p> : null}
                          {x.spell ? (
                            <div className="grid items-end gap-3 sm:grid-cols-2">
                              <Field label={tm("effectSpellClass", { n: i + 1 })} info={tm("spellClassHint")}>
                                {(p) => (
                                  <Select id={p.id} value={x.spellClass ?? ""} onChange={(e) => setEffect(i, { spellClass: e.target.value })}>
                                    <option value="">{tm("spellClassLowest")}</option>
                                    {classes.map((c) => <option key={c.code} value={c.code}>{opts.spellClasses.find((o) => o.key === c.code)?.label ?? c.name}</option>)}
                                  </Select>
                                )}
                              </Field>
                              {level ? <p className="mb-2 text-sm text-ink-soft">{level}</p> : null}
                            </div>
                          ) : null}
                        </>
                      ) : (
                        <Field label={tm("effectSpellName", { n: i + 1 })} className="max-w-md">
                          {(p) => <Input id={p.id} value={x.spellName ?? ""} onChange={(e) => setEffect(i, { spellName: e.target.value })} />}
                        </Field>
                      )}
                    </div>
                  ) : null}
                  {spell ? (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label={tm("effectCl")} hint={tm("effectClHint")} error={err(`effects.${i}.casterLevel`)}>
                        {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={x.casterLevel} onChange={(e) => setEffect(i, { casterLevel: e.target.value })} />}
                      </Field>
                      {PER_DAY_ROWS.includes(x.row) ? (
                        <Field label={tm("chargesPerDay")} hint={tm("chargesPerDayHint")} error={err(`effects.${i}.chargesPerDay`)}>
                          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={x.chargesPerDay} onChange={(e) => setEffect(i, { chargesPerDay: e.target.value })} />}
                        </Field>
                      ) : null}
                      {x.row === "continuous" ? (
                        <Field label={tm("duration")} error={err(`effects.${i}.duration`)} required>
                          {(p) => (
                            <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={x.duration} onChange={(e) => setEffect(i, { duration: e.target.value })}>
                              <option value="">{t("choose")}</option>
                              {opts.durations.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
                            </Select>
                          )}
                        </Field>
                      ) : null}
                      <Field label={tm("componentGp")} error={err(`effects.${i}.componentGp`)}>
                        {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={x.componentGp} onChange={(e) => setEffect(i, { componentGp: e.target.value })} />}
                      </Field>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-end gap-3">
                    <Field className="min-w-48 flex-1" label={tm("customFactor")} info={tm("customFactorHint")} error={err(`effects.${i}.customFactor`)}>
                      {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={x.customFactor} onChange={(e) => setEffect(i, { customFactor: e.target.value })} />}
                    </Field>
                    <Button variant="secondary" size="sm" className="mb-6" disabled={form.effects.length === 1}
                      onClick={() => set("effects", form.effects.filter((_, j) => j !== i))}>
                      {tm("remove")}
                    </Button>
                  </div>
                </div>
              );
            })}
            {form.effects.length < opts.maxEffects ? (
              <Button variant="secondary" size="sm" className="self-start" icon="plus" onClick={() => set("effects", [...form.effects, { ...EMPTY_EFFECT }])}>
                {tm("addEffect")}
              </Button>
            ) : null}
          </fieldset>
          {isSlotless && form.effects.length > 1 ? (
            <Checkbox label={tm("similar")} description={tm("similarHint")} checked={form.similar} onChange={(e) => set("similar", e.target.checked)} />
          ) : null}
          <Field label={tm("restriction")} className="max-w-md">
            {(p) => (
              <Select id={p.id} value={form.restriction} onChange={(e) => set("restriction", e.target.value)}>
                {opts.restrictions.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </Select>
            )}
          </Field>
        </div>
      )}
    </div>
  );
}
