"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatFraction } from "@/lib/crafting/form";
import type { CraftComponent, CraftLine, MaterialInfo, MundaneCraftResult } from "@/types/crafting";
import { Alert, Badge, DataItem } from "@/components/ui";

export function RuleTag({ code }: { code: string | null }) {
  if (!code) return null;
  return <span className="ml-2 whitespace-nowrap font-mono text-xs text-ink-faint">{code}</span>;
}

export function Lines({ lines }: { lines: CraftLine[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
      {lines.map((l, i) => (
        <li key={`${l.key}-${i}`}>
          {l.text}
          <RuleTag code={l.rule} />
        </li>
      ))}
    </ul>
  );
}

/** Qué cambia el material en el objeto (dureza, peso, penalizadores…), en el resultado. */
export function MaterialEffects({ material }: { material: MaterialInfo }) {
  const t = useTranslations("crafting.material");
  return (
    <section aria-labelledby="fabricacion-material">
      <div className="mb-2 flex flex-wrap items-baseline">
        <h3 id="fabricacion-material" className="font-display text-lg font-bold">{t("resultTitle", { name: material.name })}</h3>
        <RuleTag code={material.rule} />
      </div>
      {material.effects.length > 0 ? <Lines lines={material.effects} /> : null}
    </section>
  );
}

/** Tiempo de un componente: pruebas exitosas y semanas o días. */
function Time({ c, period }: { c: CraftComponent; period: MundaneCraftResult["period"] }) {
  const t = useTranslations("crafting.result");
  const locale = useLocale();
  const e = c.estimate;
  if (!e) return <>—</>;
  if (e.periods === null) return <>{t("noProgress")}</>;
  const amount = formatFraction(e.periods.num, e.periods.den, locale);
  return <>{t(period === "WEEK" ? "weeks" : "days", { n: amount, value: e.periods.num / e.periods.den })}</>;
}

/** Resultado del cálculo: lo importante arriba, la explicación paso a paso debajo. */
export function CraftResult({ result }: { result: MundaneCraftResult }) {
  const t = useTranslations("crafting.result");
  const locale = useLocale();
  const days = result.totalDays;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        {result.item ? <h3 className="font-display text-lg font-bold">{result.item.name}</h3> : null}
        {result.row ? <Badge>{result.row.name}</Badge> : null}
        {result.official ? <Badge tone="moss">{t("official")}</Badge> : <Badge tone="brass">{t("notOfficial")}</Badge>}
      </div>

      {result.unsupported.length > 0 ? (
        <Alert tone="warning" title={t("unsupportedTitle")}>
          <Lines lines={result.unsupported} />
        </Alert>
      ) : null}

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DataItem label={t("marketPrice")}>{result.marketPrice.text}</DataItem>
        <DataItem label={t("rawMaterials")}>
          {result.rawMaterialsCharge.text}
          {result.rawMaterials && result.rawMaterials.den !== 1 ? (
            <span className="block text-xs text-ink-faint">{t("exact", { value: result.rawMaterials.text })}</span>
          ) : null}
        </DataItem>
        <DataItem label={t("checkBonus")}>
          {result.row?.skillName ? `${result.row.skillName} ` : ""}
          {result.checkBonus >= 0 ? `+${result.checkBonus}` : result.checkBonus}
        </DataItem>
        <DataItem label={t("totalTime")}>
          {days ? t("days", { n: formatFraction(days.num, days.den, locale), value: days.num / days.den }) : t("notCalculated")}
        </DataItem>
      </dl>

      {result.components.length > 0 ? (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("componentsTitle")}>
          <table className="w-full min-w-[34rem] text-left text-sm">
            <caption className="mb-2 text-left font-semibold text-ink">{t("componentsTitle")}</caption>
            <thead className="border-b border-line-strong text-ink-soft">
              <tr>
                <th scope="col" className="py-1.5 pr-3 font-semibold">{t("component")}</th>
                <th scope="col" className="py-1.5 pr-3 font-semibold">{t("price")}</th>
                <th scope="col" className="py-1.5 pr-3 font-semibold">{t("dc")}</th>
                <th scope="col" className="py-1.5 pr-3 font-semibold">{t("check")}</th>
                <th scope="col" className="py-1.5 pr-3 font-semibold">{t("time")}</th>
                <th scope="col" className="py-1.5 font-semibold">{t("odds")}</th>
              </tr>
            </thead>
            <tbody>
              {result.components.map((c) => (
                <tr key={c.key} className="border-b border-line align-top">
                  <th scope="row" className="py-2 pr-3 font-semibold">{c.label}</th>
                  <td className="py-2 pr-3 tabular-nums">{c.price.text}</td>
                  <td className="py-2 pr-3 tabular-nums">{c.dc}</td>
                  <td className="py-2 pr-3">
                    {c.estimate ? (
                      <>
                        {c.estimate.total} <span className="text-ink-faint">({c.estimate.outcomeLabel})</span>
                      </>
                    ) : "—"}
                  </td>
                  <td className="py-2 pr-3"><Time c={c} period={result.period} /></td>
                  <td className="py-2">
                    {c.estimate
                      ? t("oddsText", { success: c.estimate.odds.success, none: c.estimate.odds.noProgress, ruin: c.estimate.odds.ruin })
                      : "—"}
                    {c.ruinCost ? <span className="block text-xs text-ink-faint">{t("ruinCost", { value: c.ruinCost.text })}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {result.batch ? (
        <p className="text-sm font-semibold">
          {t("batch", {
            period: t(result.period === "WEEK" ? "batchWeek" : "batchDay"),
            units: result.batch.unitsPerPeriod,
            quantity: result.batch.quantity,
            carry: result.batch.carry.num === 0 ? "none" : result.batch.carry.text,
          })}
        </p>
      ) : null}

      {result.material ? <MaterialEffects material={result.material} /> : null}

      <section aria-labelledby="fabricacion-pasos">
        <h3 id="fabricacion-pasos" className="mb-2 font-display text-lg font-bold">{t("stepsTitle")}</h3>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
          {result.steps.map((s, i) => (
            <li key={`${s.key}-${i}`}>
              {s.text}
              <RuleTag code={s.rule} />
            </li>
          ))}
        </ol>
      </section>

      {result.notes.length > 0 ? (
        <section aria-labelledby="fabricacion-notas">
          <h3 id="fabricacion-notas" className="mb-2 font-display text-lg font-bold">{t("notesTitle")}</h3>
          <Lines lines={result.notes} />
        </section>
      ) : null}

      <section aria-labelledby="fabricacion-reglas">
        <h3 id="fabricacion-reglas" className="mb-2 font-display text-lg font-bold">{t("rulesTitle")}</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {result.rules.map((r) => (
            <li key={r.code}>
              <span className="font-mono text-xs text-ink-faint">{r.code}</span> {r.name ?? ""}
              {r.origin === "HOMEBREW"
                ? <span className="ml-1 font-semibold text-brass-deep">{t("homebrewRule")}</span>
                : <span className="ml-1 text-ink-faint">v{r.version}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
