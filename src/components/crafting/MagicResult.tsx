"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatFraction } from "@/lib/crafting/form";
import type { MagicCraftResult, MagicRequirement } from "@/types/crafting";
import { Alert, Badge, DataItem } from "@/components/ui";
import { CursedVariants } from "./CurseResultView";
import { Lines, MaterialEffects, RuleTag } from "./CraftResult";

const STATUS_TONE: Record<MagicRequirement["status"], "moss" | "blood" | "brass" | "neutral"> = {
  MET: "moss",
  BLOCKING: "blood",
  DC_PLUS: "brass",
  UNKNOWN: "neutral",
};

/** Resultado de un objeto mágico: precio, coste, tiempo, CD y requisitos arriba; la explicación debajo. */
export function MagicResult({ result }: { result: MagicCraftResult }) {
  const t = useTranslations("crafting.magic.result");
  const tr = useTranslations("crafting.result");
  const locale = useLocale();
  const days = result.days;
  const name = result.item?.name ?? result.spell?.name ?? result.baseItem?.name ?? null;
  const repair = result.repair;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-lg font-bold">
          {repair ? `${t("repairTitle")} · ` : ""}
          {name ? `${result.typeLabel}: ${name}` : result.typeLabel}
        </h3>
        <Badge tone={result.pricing === "OFFICIAL" ? "moss" : "brass"}>{result.pricingLabel}</Badge>
        {result.official ? <Badge tone="moss">{tr("official")}</Badge> : <Badge tone="brass">{tr("notOfficial")}</Badge>}
      </div>

      {!result.ready ? <Alert tone="error" title={t("blockedTitle")}>{t("blocked")}</Alert> : null}
      {result.pricing === "ESTIMATE" ? <Alert tone="warning">{t("estimate")}</Alert> : null}
      {result.unsupported.length > 0 ? (
        <Alert tone="warning" title={tr("unsupportedTitle")}>
          <Lines lines={result.unsupported} />
        </Alert>
      ) : null}

      {repair ? (
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={t("repairTitle")}>
          <DataItem label={t("repairCost")}>
            {repair.costCharge.text}
            {repair.cost.den !== 1 ? <span className="block text-xs text-ink-faint">{tr("exact", { value: repair.cost.text })}</span> : null}
          </DataItem>
          <DataItem label={t("repairTime")}>
            {repair.days ? tr("days", { n: formatFraction(repair.days.num, repair.days.den, locale), value: repair.days.num / repair.days.den }) : tr("notCalculated")}
            {repair.hours ? <span className="block text-xs text-ink-faint">{t("hours", { n: repair.hours.text })}</span> : null}
          </DataItem>
        </dl>
      ) : null}
      {repair ? <h3 className="font-display text-lg font-bold">{t("repairBasis")}</h3> : null}

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DataItem label={tr("marketPrice")}>{result.marketPrice.text}</DataItem>
        <DataItem label={t("creationCost")}>
          {result.creationCostCharge.text}
          {result.creationCost.den !== 1 ? (
            <span className="block text-xs text-ink-faint">{tr("exact", { value: result.creationCost.text })}</span>
          ) : null}
        </DataItem>
        {result.suppliedItem ? <DataItem label={t("suppliedItem")}>{result.suppliedItem.text}</DataItem> : null}
        <DataItem label={t("casterLevel")}>
          {result.itemCasterLevel}
          {result.minCasterLevel !== null ? <span className="block text-xs text-ink-faint">{t("minCasterLevel", { n: result.minCasterLevel })}</span> : null}
        </DataItem>
        {result.effectiveSpellLevel !== null ? <DataItem label={t("effectiveSpellLevel")}>{result.effectiveSpellLevel}</DataItem> : null}
        {result.batch !== null ? <DataItem label={t("batch")}>{result.batch}</DataItem> : null}
        {!repair ? <DataItem label={tr("dc")}>{result.dc}</DataItem> : null}
        <DataItem label={tr("totalTime")}>
          {days ? tr("days", { n: formatFraction(days.num, days.den, locale), value: days.num / days.den }) : tr("notCalculated")}
          {result.hours ? <span className="block text-xs text-ink-faint">{t("hours", { n: result.hours.text })}</span> : null}
        </DataItem>
        <DataItem label={t("feat")}>{result.featLabel}</DataItem>
        <DataItem label={t("skills")}>{result.skills.map((s) => s.label).join(", ")}</DataItem>
        {result.charges !== null ? <DataItem label={t("charges")}>{result.charges}</DataItem> : null}
        {result.check ? (
          <DataItem label={tr("check")}>
            {result.check.total} <span className="text-ink-faint">({result.check.outcomeLabel})</span>
            <span className="block text-xs text-ink-faint">
              {t("odds", { success: result.check.successFaces, fail: result.check.failFaces, curse: result.check.curseFaces })}
            </span>
          </DataItem>
        ) : null}
      </dl>

      {result.requirements.length > 0 ? (
      <section aria-labelledby="fabricacion-requisitos">
        <h3 id="fabricacion-requisitos" className="mb-2 font-display text-lg font-bold">{t("requirementsTitle")}</h3>
        <ul className="flex flex-col gap-1.5 text-sm">
          {result.requirements.map((q, i) => (
            <li key={`${q.key}-${i}`} className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[q.status]}>{t(`status.${q.status}`, { n: q.dcPlus })}</Badge>
              <span>{q.text}</span>
              <RuleTag code={q.rule} />
            </li>
          ))}
        </ul>
      </section>
      ) : null}

      {result.material ? <MaterialEffects material={result.material} /> : null}

      <section aria-labelledby="fabricacion-pasos">
        <h3 id="fabricacion-pasos" className="mb-2 font-display text-lg font-bold">{tr("stepsTitle")}</h3>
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
          <h3 id="fabricacion-notas" className="mb-2 font-display text-lg font-bold">{tr("notesTitle")}</h3>
          <Lines lines={result.notes} />
        </section>
      ) : null}

      {result.cursedVariants?.length ? <CursedVariants variants={result.cursedVariants} /> : null}

      <section aria-labelledby="fabricacion-reglas">
        <h3 id="fabricacion-reglas" className="mb-2 font-display text-lg font-bold">{tr("rulesTitle")}</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {result.rules.map((r) => (
            <li key={r.code}>
              <span className="font-mono text-xs text-ink-faint">{r.code}</span> {r.name ?? ""}
              {r.origin === "HOMEBREW"
                ? <span className="ml-1 font-semibold text-brass-deep">{tr("homebrewRule")}</span>
                : <span className="ml-1 text-ink-faint">v{r.version}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
