"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CraftOutcome, WizardDraft } from "@/types/craftingStandalone";
import { useLocale, useTranslations } from "next-intl";
import { useCraftingApi } from "@/lib/crafting/rulesetApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import {
  ARMOR_ROW,
  COMPOSITE_ROWS,
  EMPTY_FORM,
  STEPS,
  allowsMasterwork,
  allowsRepair,
  buildRequest,
  isPoisonForm,
  masterworkKindsFor,
  needsComplexity,
  rowOf,
  validateStep,
  type CraftForm,
  type StepErrors,
} from "@/lib/crafting/form";
import {
  EMPTY_MATERIAL,
  allowsMaterial,
  materialRequest,
  validateMaterial,
  type MaterialErrors,
  type MaterialForm,
} from "@/lib/crafting/materialForm";
import type { MundaneCraftRequest, MundaneCraftResult } from "@/types/crafting";
import { Alert, Button, Checkbox, ErrorState, Field, Input, LoadingState, Select, Stepper } from "@/components/ui";
import { CategoryStep, Radio, type CraftCategory } from "./CategoryStep";
import { RollD20Button } from "./RollD20Button";
import { CraftResult } from "./CraftResult";
import { ItemPicker } from "./ItemPicker";
import { MaterialFields } from "./MaterialFields";
import { PoisonSummary } from "./PoisonSummary";

/**
 * Asistente de Artesanía (objetos mundanos, libro básico págs. 90-91). Seis pasos: categoría, objeto,
 * opciones, fabricante, condiciones y resultado. Cada cambio pide una vista previa al servidor, que es el
 * que calcula; el front solo valida lo que se escribe.
 *
 * Las opciones dependen del objeto: un veneno (R-VEN) solo pide las dosis y «uso de venenos»; la gran calidad
 * aparece en armas, armaduras, escudos y herramientas; el material especial (R-MAT), en lo que puede ser de metal
 * o de madera; reparar, en lo que no se gasta al usarse.
 */
export function MundaneWizard({ onCategory, onUse, useLabel, initialDraft, resultActions }: {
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
  const locale = useLocale();
  const api = useCraftingApi();
  const options = useAsync(() => api.getMundaneOptions("PF1E"), [api]);
  const initial = initialDraft?.wizard === "mundane" ? initialDraft : null;
  const [form, setForm] = useState<CraftForm>(() => (initial ? { ...EMPTY_FORM, ...initial.form } : EMPTY_FORM));
  const [step, setStep] = useState(initial ? STEPS.length - 2 : 0);
  const [reached, setReached] = useState(initial ? STEPS.length - 2 : 0);
  const [errors, setErrors] = useState<StepErrors>({});
  const [preview, setPreview] = useState<MundaneCraftResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [result, setResult] = useState<MundaneCraftResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [mat, setMat] = useState<MaterialForm>(() => (initial?.mat ? { ...EMPTY_MATERIAL, ...initial.mat } : EMPTY_MATERIAL));
  const [matErrors, setMatErrors] = useState<MaterialErrors>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [lastReq, setLastReq] = useState<MundaneCraftRequest | null>(null);
  const category: CraftCategory = "mundane";
  const rows = options.data?.rows ?? [];
  const manualSkill = form.source === "manual" ? rows.find((r) => r.key === form.dcRow)?.skill ?? null : null;
  const materialAllowed = !isPoisonForm(form) && allowsMaterial(form.item, { manual: form.source === "manual", rowSkill: manualSkill });

  const setMaterial = (patch: Partial<MaterialForm>) => {
    setMat((m) => ({ ...m, ...patch }));
    setMatErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(patch) as (keyof MaterialForm)[]) delete next[k];
      return next;
    });
  };

  /** El pedido, con el material si se marcó «Hacerlo de un material especial». */
  const request = (opts: { preview?: boolean } = {}): MundaneCraftRequest | null => {
    const req = buildRequest(form, opts);
    if (!req || !form.withMaterial || !materialAllowed) return req;
    const m = materialRequest(mat, { manual: form.source === "manual", item: form.item, options: options.data?.materials });
    if (m) req.material = m;
    return req;
  };

  const set = <K extends keyof CraftForm>(key: K, value: CraftForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Vista previa: precio, CD y materia prima mientras se completa el asistente.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const previewReq = useMemo(() => JSON.stringify(request({ preview: true })), [form, mat, materialAllowed, options.data]);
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

  const row = rowOf(form, preview?.row?.key);
  const skill = form.source === "manual" ? options.data?.rows.find((r) => r.key === form.dcRow)?.skill : preview?.row?.skill;
  const stepKey = STEPS[step];
  const poisonMode = isPoisonForm(form);
  const masterworkTool = form.source === "library" ? preview?.masterworkTool ?? null : null;
  const availableMasterwork = (options.data?.masterwork ?? []).map((o) => o.key);
  const manualMasterwork = masterworkKindsFor(form, rows, availableMasterwork);
  const repairAllowed = allowsRepair(form, rows);

  // Lo que el objeto elegido no admite se desmarca: así no viaja en el pedido una opción que no se ve.
  useEffect(() => {
    if (form.repair && !repairAllowed) setForm((f) => ({ ...f, repair: false }));
  }, [form.repair, repairAllowed]);
  useEffect(() => {
    if (form.source === "manual" && form.masterworkKind !== "NONE" && options.data && !manualMasterwork.includes(form.masterworkKind)) {
      setForm((f) => ({ ...f, masterworkKind: "NONE", masterworkPrice: "" }));
    }
  }, [form.source, form.masterworkKind, manualMasterwork, options.data]);
  useEffect(() => {
    if (form.withMaterial && !materialAllowed) setForm((f) => ({ ...f, withMaterial: false }));
  }, [form.withMaterial, materialAllowed]);

  // El progreso en po solo vale en Artesanía (alquimia): si el objeto cambia a otra habilidad, se desmarca.
  useEffect(() => {
    if (skill && skill !== "craft.alchemy" && form.progressInGold) setForm((f) => ({ ...f, progressInGold: false }));
  }, [skill, form.progressInGold]);

  const goTo = (i: number) => {
    setStep(i);
    setReached((r) => Math.max(r, i));
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const next = async () => {
    const e = validateStep(stepKey, form, preview?.row?.key);
    setErrors(e);
    const me = form.withMaterial && materialAllowed && stepKey === "options"
      ? validateMaterial(mat, { manual: form.source === "manual", required: true, options: options.data?.materials ?? [], item: form.item })
      : {};
    setMatErrors(me);
    if (Object.values(e).some(Boolean) || Object.values(me).some(Boolean)) return;
    if (STEPS[step + 1] === "result") {
      const req = request();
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
    setForm(EMPTY_FORM);
    setMat(EMPTY_MATERIAL);
    setResult(null);
    setPreview(null);
    setReached(0);
    goTo(0);
  };

  if (options.loading) return <LoadingState />;
  if (options.error || !options.data) return <ErrorState message={options.error ?? ""} onRetry={options.reload} />;
  const opts = options.data;
  const err = (k: keyof CraftForm) => (errors[k] ? t(`errors.${errors[k]}`) : null);
  const complexityRows = opts.rows.filter((r) => r.manual);
  // Arma de un tamaño que el libro no da (D-10): el multiplicador lo escribe el usuario.
  const customSize = row !== null && opts.weaponSizeRows.includes(row)
    ? opts.weaponSizes.find((s) => s.key === form.size && s.book === null) ?? null
    : null;

  return (
    <div className="flex flex-col gap-6">
      <Stepper
        label={t("stepsLabel")}
        steps={STEPS.map((k) => ({ key: k, label: t(`steps.${k}`) }))}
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
          <CategoryStep value={category} onChange={(c) => c !== category && onCategory?.(c)} />
        ) : null}

        {stepKey === "item" ? (
          <>
            <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
              <legend className="mb-2 text-sm text-ink-soft">{t("item.sourceLegend")}</legend>
              <Radio name="origen" value="library" checked={form.source === "library"} onChange={() => set("source", "library")} label={t("item.library")} />
              <Radio name="origen" value="manual" checked={form.source === "manual"} onChange={() => { setForm((f) => ({ ...f, source: "manual", dcRow: "", withMaterial: false })); setMat(EMPTY_MATERIAL); }} label={t("item.manual")} />
            </fieldset>
            {form.source === "library" ? (
              <>
                <ItemPicker browse value={form.item} locale={locale}
                  onChange={(item) => {
                    setForm((f) => ({ ...f, item, dcRow: "", masterwork: false, withMaterial: false, poisonUse: false, repair: false }));
                    setMat(EMPTY_MATERIAL);
                  }} />
                {err("item") ? <p className="text-sm text-blood">{err("item")}</p> : null}
                {needsComplexity(form.item) ? (
                  <Field label={t("item.complexity")} info={t("item.complexityHint")} error={err("dcRow")} required>
                    {(p) => (
                      <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.dcRow} onChange={(e) => set("dcRow", e.target.value)}>
                        <option value="">{t("choose")}</option>
                        {complexityRows.map((r) => <option key={r.key} value={r.key}>{r.name} (CD {r.dc})</option>)}
                      </Select>
                    )}
                  </Field>
                ) : null}
              </>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("item.row")} info={t("item.rowHint")} error={err("dcRow")} required className="sm:col-span-2">
                  {(p) => (
                    <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.dcRow} onChange={(e) => set("dcRow", e.target.value)}>
                      <option value="">{t("choose")}</option>
                      {opts.rows.map((r) => (
                        <option key={r.key} value={r.key}>{r.name}{r.dc !== null ? ` (CD ${r.dc}${r.key === ARMOR_ROW ? " + CA" : ""})` : ""}</option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label={t("item.price")} info={t("item.priceHint")} error={err("price")} required>
                  {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={form.price} onChange={(e) => set("price", e.target.value)} />}
                </Field>
                {form.dcRow === ARMOR_ROW ? (
                  <Field label={t("item.armorBonus")} error={err("armorBonus")} required>
                    {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.armorBonus} onChange={(e) => set("armorBonus", e.target.value)} />}
                  </Field>
                ) : null}
                {COMPOSITE_ROWS.includes(form.dcRow) ? (
                  <Field label={t("item.bow")}>
                    {(p) => (
                      <Select id={p.id} value={form.bow} onChange={(e) => set("bow", e.target.value as CraftForm["bow"])}>
                        <option value="COMPOSITE_LONG">{t("item.bowLong")}</option>
                        <option value="COMPOSITE_SHORT">{t("item.bowShort")}</option>
                      </Select>
                    )}
                  </Field>
                ) : null}
              </div>
            )}
          </>
        ) : null}

        {stepKey === "options" && poisonMode ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("options.doses")} info={t("options.dosesHint")} error={err("quantity")}>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />}
            </Field>
            <Checkbox className="sm:col-span-2" label={t("poison.poisonUse")} description={t("poison.poisonUseHint")}
              checked={form.poisonUse} onChange={(e) => set("poisonUse", e.target.checked)} />
          </div>
        ) : null}

        {stepKey === "options" && !poisonMode ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("options.quantity")} info={t("options.quantityHint")} error={err("quantity")}>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />}
            </Field>
            {row !== null && COMPOSITE_ROWS.includes(row) ? (
              <Field label={t("options.strength")} hint={t("options.strengthHint", { max: opts.maxStrength })} error={err("strength")}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.strength} onChange={(e) => set("strength", e.target.value)} />}
              </Field>
            ) : null}
            {form.source === "library" && allowsMasterwork(form, { tool: masterworkTool }) ? (
              <Checkbox className="sm:col-span-2" label={t("options.masterwork")}
                description={masterworkTool
                  ? t("options.masterworkToolHint", { extra: masterworkTool.component.text, name: masterworkTool.name })
                  : t("options.masterworkHint")}
                checked={form.masterwork} onChange={(e) => set("masterwork", e.target.checked)} />
            ) : null}
            {form.source === "manual" && manualMasterwork.length > 0 ? (
              <>
                <Field label={t("options.masterworkKind")}>
                  {(p) => (
                    <Select id={p.id} value={form.masterworkKind} onChange={(e) => set("masterworkKind", e.target.value as CraftForm["masterworkKind"])}>
                      {opts.masterwork.filter((o) => o.key === "NONE" || manualMasterwork.includes(o.key as CraftForm["masterworkKind"]))
                        .map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                    </Select>
                  )}
                </Field>
                {form.masterworkKind === "TOOL" ? (
                  <Field label={t("options.masterworkPrice")} info={t("options.masterworkPriceHint")} error={err("masterworkPrice")} required>
                    {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={form.masterworkPrice} onChange={(e) => set("masterworkPrice", e.target.value)} />}
                  </Field>
                ) : null}
              </>
            ) : null}
            {row === ARMOR_ROW ? (
              <>
                <Field label={t("options.size")} info={t("options.sizeHint")}>
                  {(p) => (
                    <Select id={p.id} aria-describedby={p.describedBy} value={form.size} onChange={(e) => set("size", e.target.value)}>
                      {opts.sizes.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                    </Select>
                  )}
                </Field>
                <Checkbox label={t("options.nonHumanoid")} checked={!form.humanoid} onChange={(e) => set("humanoid", !e.target.checked)} className="self-end" />
              </>
            ) : null}
            {row !== null && opts.weaponSizeRows.includes(row) ? (
              <>
                <Field label={t("options.weaponSize")} info={t("options.weaponSizeHint")}>
                  {(p) => (
                    <Select id={p.id} aria-describedby={p.describedBy} value={form.size} onChange={(e) => set("size", e.target.value)}>
                      {opts.weaponSizes.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                    </Select>
                  )}
                </Field>
                {customSize ? (
                  <div className="flex flex-col gap-3 sm:col-span-2">
                    <Alert tone="warning">{t("options.sizeNotInBook", { size: customSize.label })}</Alert>
                    <div className="flex flex-wrap items-end gap-3">
                      <Field className="min-w-48 flex-1" label={t("options.sizeMultiplier")} error={err("sizeMultiplier")}
                        hint={customSize.suggested ? t("options.sizeMultiplierHint", { x: customSize.suggested.text }) : t("options.sizeMultiplierHintNone")}>
                        {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="decimal" value={form.sizeMultiplier} onChange={(e) => set("sizeMultiplier", e.target.value)} />}
                      </Field>
                      {customSize.suggested ? (
                        <Button variant="secondary" size="sm" className="mb-6" onClick={() => set("sizeMultiplier", customSize.suggested!.text)}>
                          {t("options.useSuggested", { x: customSize.suggested.text })}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
            {materialAllowed && opts.materials.length > 0 ? (
              <div className="flex flex-col gap-3 sm:col-span-2">
                <Checkbox label={t("options.withMaterial")} description={t("options.withMaterialHint")}
                  checked={form.withMaterial} onChange={(e) => { set("withMaterial", e.target.checked); if (!e.target.checked) setMat(EMPTY_MATERIAL); }} />
                {form.withMaterial ? (
                  <MaterialFields value={mat} onChange={setMaterial} options={opts.materials}
                    manual={form.source === "manual"} item={form.item} errors={matErrors} required />
                ) : null}
              </div>
            ) : null}
            {repairAllowed ? (
              <Checkbox className="sm:col-span-2" label={t("options.repair")} description={t("options.repairHint")}
                checked={form.repair} onChange={(e) => set("repair", e.target.checked)} />
            ) : null}
          </div>
        ) : null}

        {stepKey === "crafter" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("crafter.skillBonus", { skill: preview?.row?.skillName ?? t("crafter.craft") })} info={t("crafter.skillBonusHint")} error={err("skillBonus")} required>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={form.skillBonus} onChange={(e) => set("skillBonus", e.target.value)} />}
            </Field>
            <Field label={t("crafter.tools")}>
              {(p) => (
                <Select id={p.id} value={form.tools} onChange={(e) => set("tools", e.target.value as CraftForm["tools"])}>
                  {opts.tools.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                </Select>
              )}
            </Field>
            {skill === "craft.alchemy" ? (
              <>
                <Checkbox className="sm:col-span-2" label={t("crafter.alchemyLab")} description={t("crafter.alchemyLabHint")}
                  checked={form.alchemyLab} onChange={(e) => set("alchemyLab", e.target.checked)} />
                <Checkbox className="sm:col-span-2" label={t("crafter.progressInGold")} description={t("crafter.progressInGoldHint")}
                  checked={form.progressInGold} onChange={(e) => set("progressInGold", e.target.checked)} />
              </>
            ) : null}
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
          <>
            {result.poison ? <PoisonSummary poison={result.poison} /> : null}
            <CraftResult result={result} />
          </>
        ) : null}
      </section>

      {stepKey === "result" && resultActions && lastReq
        ? resultActions({
          kind: "MUNDANE",
          request: lastReq,
          draft: form.withMaterial ? { wizard: "mundane", form, mat } : { wizard: "mundane", form },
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
              {preview.components[0] ? <div><dt className="inline text-ink-faint">{t("preview.dc")} </dt><dd className="inline font-semibold">{preview.components.map((c) => c.dc).join(" / ")}</dd></div> : null}
              {preview.row ? <div><dt className="inline text-ink-faint">{t("preview.skill")} </dt><dd className="inline font-semibold">{preview.row.skillName}</dd></div> : null}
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
          <Button onClick={next} loading={calculating}>{STEPS[step + 1] === "result" ? t("calculate") : t("next")}</Button>
        )}
      </div>
    </div>
  );
}
