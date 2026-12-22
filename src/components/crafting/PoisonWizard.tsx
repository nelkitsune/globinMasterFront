"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CraftOutcome, WizardDraft } from "@/types/craftingStandalone";
import { useLocale, useTranslations } from "next-intl";
import { useCraftingApi } from "@/lib/crafting/rulesetApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import {
  EMPTY_POISON,
  POISON_STEPS,
  buildPoisonRequest,
  validatePoisonStep,
  type PoisonErrors,
  type PoisonForm,
} from "@/lib/crafting/poisonForm";
import type { MundaneCraftRequest, MundaneCraftResult } from "@/types/crafting";
import { Alert, Button, Checkbox, ErrorState, Field, Input, LoadingState, Select, Stepper } from "@/components/ui";
import { CategoryStep, Radio, type CraftCategory } from "./CategoryStep";
import { RollD20Button } from "./RollD20Button";
import { CraftResult } from "./CraftResult";
import { ItemPicker } from "./ItemPicker";
import { PoisonSummary } from "./PoisonSummary";

/**
 * Asistente de venenos (R-VEN, libro básico pág. 558). Un veneno se fabrica con Artesanía (alquimia) como un objeto
 * mundano, con la CD de su salvación de Fortaleza; un 1 natural expone al fabricante, salvo con «uso de venenos».
 * El cálculo lo hace el servidor; el veneno sale de la biblioteca (Tabla 16-2).
 */
export function PoisonWizard({ onCategory, onUse, useLabel, initialDraft, resultActions }: {
  onCategory?: (c: CraftCategory) => void;
  /** En una campaña, el resultado ofrece pasar el pedido a una fabricación (Etapa 6). */
  onUse?: (req: MundaneCraftRequest) => void;
  useLabel?: string;
  /**
   * Sin campaña (Etapa 7): `initialDraft` abre el asistente con un borrador guardado (en el último paso antes del
   * resultado) y `resultActions` dibuja las acciones del resultado (guardar, compartir, exportar).
   */
  initialDraft?: WizardDraft | null;
  resultActions?: (outcome: CraftOutcome) => ReactNode;
} = {}) {
  const t = useTranslations("crafting");
  const tp = useTranslations("crafting.poison");
  const locale = useLocale();
  const api = useCraftingApi();
  const options = useAsync(() => api.getMundaneOptions("PF1E"), [api]);
  const initial = initialDraft?.wizard === "poison" ? initialDraft : null;
  const [form, setForm] = useState<PoisonForm>(() => (initial ? { ...EMPTY_POISON, ...initial.form } : EMPTY_POISON));
  const [step, setStep] = useState(initial ? POISON_STEPS.length - 2 : 0);
  const [reached, setReached] = useState(initial ? POISON_STEPS.length - 2 : 0);
  const [errors, setErrors] = useState<PoisonErrors>({});
  const [preview, setPreview] = useState<MundaneCraftResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [result, setResult] = useState<MundaneCraftResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [lastReq, setLastReq] = useState<MundaneCraftRequest | null>(null);

  const set = <K extends keyof PoisonForm>(key: K, value: PoisonForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const previewReq = useMemo(() => JSON.stringify(buildPoisonRequest(form, { preview: true })), [form]);
  useEffect(() => {
    const req = JSON.parse(previewReq);
    if (!req) {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      api.calculateMundane(req)
        .then((r) => !cancelled && (setPreview(r), setPreviewError(null)))
        .catch((err) => !cancelled && (setPreview(null), setPreviewError(getErrorMessage(err))));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [previewReq, locale, api]);

  const stepKey = POISON_STEPS[step];
  const goTo = (i: number) => {
    setStep(i);
    setReached((r) => Math.max(r, i));
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const next = async () => {
    const e = validatePoisonStep(stepKey, form);
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    if (POISON_STEPS[step + 1] === "result") {
      const req = buildPoisonRequest(form);
      if (!req) return;
      setCalculating(true);
      setCalcError(null);
      try {
        setResult(await api.calculateMundane(req));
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
    setForm(EMPTY_POISON);
    setResult(null);
    setPreview(null);
    setReached(0);
    goTo(0);
  };

  if (options.loading) return <LoadingState />;
  if (options.error || !options.data) return <ErrorState message={options.error ?? ""} onRetry={options.reload} />;
  const opts = options.data;
  const err = (k: keyof PoisonForm) => (errors[k] ? t(`errors.${errors[k]}`) : null);
  const poison = result?.poison ?? null;

  return (
    <div className="flex flex-col gap-6">
      <Stepper
        label={t("stepsLabel")}
        steps={POISON_STEPS.map((k) => ({ key: k, label: t(`steps.${k}`) }))}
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
          <CategoryStep value="poison" onChange={(c) => c !== "poison" && onCategory?.(c)} />
        ) : null}

        {stepKey === "poison" ? (
          <>
            <p className="text-sm text-ink-soft">{tp("intro")}</p>
            <ItemPicker value={form.item} locale={locale} categories={["CONSUMABLE"]} subtype="poison" label={tp("search")}
              onChange={(item) => set("item", item)} />
            {err("item") ? <p className="text-sm text-blood">{err("item")}</p> : null}
            <Field label={tp("quantity")} hint={tp("quantityHint")} error={err("quantity")} className="max-w-[16rem]">
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />}
            </Field>
          </>
        ) : null}

        {stepKey === "crafter" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("crafter.skillBonus", { skill: preview?.row?.skillName ?? t("crafter.craft") })} hint={t("crafter.skillBonusHint")} error={err("skillBonus")} required>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.skillBonus} onChange={(e) => set("skillBonus", e.target.value)} />}
            </Field>
            <Field label={t("crafter.tools")}>
              {(p) => (
                <Select id={p.id} value={form.tools} onChange={(e) => set("tools", e.target.value as PoisonForm["tools"])}>
                  {opts.tools.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                </Select>
              )}
            </Field>
            <Checkbox className="sm:col-span-2" label={t("crafter.alchemyLab")} description={t("crafter.alchemyLabHint")}
              checked={form.alchemyLab} onChange={(e) => set("alchemyLab", e.target.checked)} />
            <Checkbox className="sm:col-span-2" label={tp("poisonUse")} description={tp("poisonUseHint")}
              checked={form.poisonUse} onChange={(e) => set("poisonUse", e.target.checked)} />
            <Checkbox className="sm:col-span-2" label={t("crafter.progressInGold")} description={t("crafter.progressInGoldHint")}
              checked={form.progressInGold} onChange={(e) => set("progressInGold", e.target.checked)} />
            <p className="text-sm text-ink-faint sm:col-span-2">{t("crafter.manualNote")}</p>
          </div>
        ) : null}

        {stepKey === "conditions" ? (
          <div className="flex flex-col gap-5">
            <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
              <legend className="mb-2 text-sm font-semibold text-ink">{t("conditions.period")}</legend>
              <Radio name="ritmo" value="WEEK" checked={form.period === "WEEK"} onChange={() => set("period", "WEEK")} label={t("conditions.week")} />
              <Radio name="ritmo" value="DAY" checked={form.period === "DAY"} onChange={() => set("period", "DAY")} label={t("conditions.day")} hint={t("conditions.dayHint")} />
            </fieldset>
            {opts.dcRaise > 0 ? (
              <Checkbox label={t("conditions.raiseDc", { n: opts.dcRaise })} description={t("conditions.raiseDcHint")}
                checked={form.raiseDc} onChange={(e) => set("raiseDc", e.target.checked)} />
            ) : null}
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold text-ink">{t("conditions.roll")}</legend>
              {opts.takeTen ? (
                <Radio name="tirada" value="take10" checked={form.rollMode === "take10"} onChange={() => set("rollMode", "take10")} label={t("conditions.take10")} hint={t("conditions.take10Hint")} />
              ) : null}
              <Radio name="tirada" value="roll" checked={form.rollMode === "roll" || !opts.takeTen} onChange={() => set("rollMode", "roll")} label={t("conditions.rollValue")} />
              {form.rollMode === "roll" || !opts.takeTen ? (
                <Field label={t("conditions.d20")} error={err("d20")} className="max-w-[12rem]">
                  {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.d20} onChange={(e) => { set("d20", e.target.value); set("rollMode", "roll"); }} />}
                </Field>
              ) : null}
              <RollD20Button onRolled={(n) => { set("d20", String(n)); set("rollMode", "roll"); }} />
            </fieldset>
          </div>
        ) : null}

        {stepKey === "result" && result ? (
          <div className="flex flex-col gap-6">
            {poison ? <PoisonSummary poison={poison} /> : null}
            <CraftResult result={result} />
          </div>
        ) : null}
      </section>

      {stepKey === "result" && resultActions && lastReq
        ? resultActions({
          kind: "MUNDANE",
          request: lastReq,
          draft: { wizard: "poison", form },
          suggestedName: result?.item?.name ?? null,
          rules: result?.rules ?? [],
        })
        : null}

      {stepKey !== "result" && stepKey !== "category" ? (
        <aside aria-label={t("preview.label")} aria-live="polite" className="rounded-[var(--radius-card)] border border-line bg-vellum p-4 text-sm">
          {preview ? (
            <dl className="flex flex-wrap gap-x-6 gap-y-1">
              <div><dt className="inline text-ink-faint">{t("preview.price")} </dt><dd className="inline font-semibold">{preview.marketPrice.text}</dd></div>
              <div><dt className="inline text-ink-faint">{t("preview.raw")} </dt><dd className="inline font-semibold">{preview.rawMaterialsCharge.text}</dd></div>
              {preview.poison ? <div><dt className="inline text-ink-faint">{t("preview.dc")} </dt><dd className="inline font-semibold">{preview.poison.fortDc}</dd></div> : null}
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
          <Button onClick={next} loading={calculating}>{POISON_STEPS[step + 1] === "result" ? t("calculate") : t("next")}</Button>
        )}
      </div>
    </div>
  );
}
