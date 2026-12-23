"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useCraftingApi } from "@/lib/crafting/rulesetApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import type { CurseIntermittent, CurseRequest, CurseResult, MagicItemType } from "@/types/crafting";
import { Alert, Button, ErrorState, Field, Input, LoadingState, Select, Stepper } from "@/components/ui";
import { CategoryStep, Radio, type CraftCategory } from "./CategoryStep";
import { CurseResultView } from "./CurseResultView";
import { PrintSheet } from "./standalone/PrintSheet";

const STEPS = ["category", "curse", "result"] as const;
const INT = /^\d+$/;

/**
 * Objeto maldito (R-MAL, libro básico págs. 535-538): un objeto mágico cuya prueba de creación falló por 5 o más.
 * Tira en la Tabla 15-27 y, si corresponde, en la tabla que sigue. Las tiradas se pueden escribir (las del
 * director) o dejar al servidor. Lo que el libro deja en manos del director (requisitos, variedad del
 * funcionamiento intermitente) se elige, no se sortea.
 */
export function CurseWizard({ onCategory }: { onCategory?: (c: CraftCategory) => void } = {}) {
  const t = useTranslations("crafting");
  const tc = useTranslations("crafting.curse");
  const api = useCraftingApi();
  const options = useAsync(() => api.getMagicOptions("PF1E"), [api]);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [type, setType] = useState<MagicItemType | "">("");
  const [casterLevel, setCasterLevel] = useState("");
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [variety, setVariety] = useState<CurseIntermittent | "">("");
  const [result, setResult] = useState<CurseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stepKey = STEPS[step];

  const goTo = (i: number) => {
    setStep(i);
    setReached((r) => Math.max(r, i));
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const send = async (req: CurseRequest) => {
    setLoading(true);
    setError(null);
    try {
      setResult(await api.rollCurse(req));
      goTo(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const base = (): CurseRequest => ({
    edition: "PF1E",
    ...(type ? { type } : {}),
    ...(casterLevel ? { casterLevel: Number(casterLevel) } : {}),
  });

  const roll = () => {
    const e: Record<string, string | undefined> = {};
    const pct = (v: string) => v === "" || (INT.test(v) && Number(v) >= 1 && Number(v) <= 100);
    if (!pct(first.trim())) e.first = tc("dieInvalid");
    if (!pct(second.trim())) e.second = tc("dieInvalid");
    if (second.trim() && !first.trim()) e.second = tc("secondNeedsFirst");
    if (casterLevel.trim() && (!INT.test(casterLevel.trim()) || Number(casterLevel) < 1 || Number(casterLevel) > 20)) {
      e.casterLevel = tc("casterLevelInvalid");
    }
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    const rolls = [first, second].map((v) => v.trim()).filter(Boolean).map(Number);
    setVariety("");
    void send({ ...base(), ...(rolls.length ? { rolls } : {}) });
  };

  // Funcionamiento intermitente: se repite el pedido con las mismas tiradas y la variedad elegida.
  const choose = () => {
    if (!result || !variety) return;
    void send({ ...base(), rolls: result.dice, intermittent: variety });
  };

  const restart = () => {
    setResult(null);
    setFirst("");
    setSecond("");
    setVariety("");
    setReached(0);
    goTo(0);
  };

  if (options.loading) return <LoadingState />;
  if (options.error || !options.data) return <ErrorState message={options.error ?? ""} onRetry={options.reload} />;

  return (
    <div className="flex flex-col gap-6">
      <Stepper
        label={t("stepsLabel")}
        steps={STEPS.map((k) => ({ key: k, label: t(`steps.${k}`) }))}
        current={step}
        reached={Math.min(reached, result ? 2 : 1)}
        onSelect={(i) => (i < 2 || result ? goTo(i) : undefined)}
      />

      <section aria-labelledby="fabricacion-paso" className="flex flex-col gap-5">
        <h2 id="fabricacion-paso" ref={headingRef} tabIndex={-1} className="font-display text-xl font-bold focus:outline-none">
          {t(`steps.${stepKey}`)}
        </h2>

        {stepKey === "category" ? (
          <CategoryStep value="cursed" onChange={(c) => c !== "cursed" && onCategory?.(c)} />
        ) : null}

        {stepKey === "curse" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-ink-soft">{tc("intro")}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tc("type")} info={tc("typeHint")}>
                {(p) => (
                  <Select id={p.id} aria-describedby={p.describedBy} value={type} onChange={(e) => setType(e.target.value as MagicItemType | "")}>
                    <option value="">{tc("anyType")}</option>
                    {options.data!.types.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                  </Select>
                )}
              </Field>
              <Field label={tc("casterLevel")} info={tc("casterLevelHint")} error={errors.casterLevel}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={casterLevel} onChange={(e) => setCasterLevel(e.target.value)} />}
              </Field>
              <Field label={tc("first")} hint={tc("firstHint")} error={errors.first}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={first} onChange={(e) => setFirst(e.target.value)} />}
              </Field>
              <Field label={tc("second")} info={tc("secondHint")} error={errors.second}>
                {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={second} onChange={(e) => setSecond(e.target.value)} />}
              </Field>
            </div>
          </div>
        ) : null}

        {stepKey === "result" && result ? (
          <>
            {result.needsChoice ? (
              <fieldset className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-line bg-vellum p-4">
                <legend className="px-1 text-sm font-semibold">{tc("chooseVariety")}</legend>
                <p className="text-sm text-ink-soft">{tc("chooseVarietyHint")}</p>
                {result.intermittentOptions.map((o) => (
                  <Radio key={o.key} name="variedad" value={o.key} checked={variety === o.key} onChange={(v) => setVariety(v as CurseIntermittent)}
                    label={o.label} hint={tc(`varietyHint.${o.key}`, { n: o.key === "UNRELIABLE" ? result.unreliablePercent ?? 0 : result.uncontrolledPercent ?? 0 })} />
                ))}
                <div>
                  <Button size="sm" onClick={choose} disabled={!variety} loading={loading}>{tc("continue")}</Button>
                </div>
              </fieldset>
            ) : null}
            <CurseResultView result={result} />
            {/* D-49: la maldición no se guarda ni se comparte (depende de las tiradas); se puede imprimir. */}
            <PrintSheet name={result.codeName} rules={result.rules} />
          </>
        ) : null}
      </section>

      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="flex flex-wrap gap-3">
        {step > 0 ? <Button variant="secondary" onClick={() => goTo(step - 1)}>{t("back")}</Button> : null}
        {stepKey === "category" ? <Button onClick={() => goTo(1)}>{t("next")}</Button> : null}
        {stepKey === "curse" ? <Button onClick={roll} loading={loading} icon="dice">{tc("roll")}</Button> : null}
        {stepKey === "result" ? (
          <>
            <Button variant="secondary" onClick={() => window.print()} icon="scroll">{tc("print")}</Button>
            <Button variant="secondary" onClick={() => { setFirst(""); setSecond(""); goTo(1); }}>{tc("rollAgain")}</Button>
            <Button onClick={restart} icon="refresh">{t("restart")}</Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
