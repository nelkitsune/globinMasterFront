"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ROUTES } from "@/lib/routes";
import type { CursedVariant, CurseResult } from "@/types/crafting";
import { Alert, Badge, DataItem } from "@/components/ui";
import { Lines, RuleTag } from "./CraftResult";

const itemHref = (id: number) => ROUTES.pf.item(id);

/** Objetos malditos específicos que podría dar la creación de un objeto (R-MAL-06), con su línea «CREACIÓN». */
export function CursedVariants({ variants }: { variants: CursedVariant[] }) {
  const t = useTranslations("crafting.curse");
  if (!variants.length) return null;
  return (
    <section aria-labelledby="malditos-posibles" className="flex flex-col gap-2">
      <h3 id="malditos-posibles" className="font-semibold">{t("variantsTitle")}</h3>
      <p className="text-sm text-ink-soft">{t("variantsHint")}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
        {variants.map((v) => (
          <li key={v.id}>
            <Link href={itemHref(v.id)} className="text-moss-700 underline hover:text-moss-800">{v.name}</Link>
            {v.origin ? <span className="text-ink-faint"> ({t("variantOrigin", { origin: v.origin })})</span> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Resultado de la tirada de la maldición: las tiradas con sus filas y lo que eso implica (CD, requisitos…). */
export function CurseResultView({ result }: { result: CurseResult }) {
  const t = useTranslations("crafting.curse");
  const tr = useTranslations("crafting.result");
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-lg font-bold">{result.codeName}</h3>
        {result.official ? <Badge tone="moss">{tr("official")}</Badge> : <Badge tone="brass">{tr("notOfficial")}</Badge>}
      </div>

      {result.unsupported.length > 0 ? (
        <Alert tone="warning" title={tr("unsupportedTitle")}>
          <Lines lines={result.unsupported} />
        </Alert>
      ) : null}

      <ol className="flex flex-col gap-3">
        {result.rolls.map((r, i) => (
          <li key={i} className="rounded-[var(--radius-card)] border border-line bg-vellum p-4 text-sm">
            <p className="text-ink-faint">
              <Link href={ROUTES.codex.item("pf1", "tables", r.tableId)} className="underline hover:text-ink">{r.tableName}</Link>
              <RuleTag code={r.rule} />
            </p>
            <p className="mt-1">
              <span className="font-mono font-semibold">{t("die", { n: r.die })}</span>
              <span className="text-ink-faint"> · {t("range", { min: r.min, max: r.max })}</span>
            </p>
            <p className="mt-1 font-medium">
              {r.item ? <Link href={itemHref(r.item.id)} className="text-moss-700 underline hover:text-moss-800">{r.text}</Link> : r.text}
            </p>
          </li>
        ))}
      </ol>

      {result.intermittent === "UNRELIABLE" && result.unreliablePercent !== null ? (
        <Alert tone="info">{t("unreliable", { n: result.unreliablePercent })}</Alert>
      ) : null}
      {result.intermittent === "UNCONTROLLED" && result.uncontrolledPercent !== null ? (
        <Alert tone="info">{t("uncontrolled", { n: result.uncontrolledPercent })}</Alert>
      ) : null}
      {result.intermittent === "DEPENDENT" ? <Alert tone="info">{t("dependent")}</Alert> : null}

      {result.requirements.length > 0 ? (
        <section aria-labelledby="maldicion-requisitos" className="flex flex-col gap-2">
          <h3 id="maldicion-requisitos" className="font-semibold">{t("requirementsTitle")}</h3>
          <p className="text-sm text-ink-soft">{t("requirementsHint")}</p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
            {result.requirements.map((q, i) => <li key={i}>{q}</li>)}
          </ul>
        </section>
      ) : null}

      <dl className="grid gap-4 sm:grid-cols-3">
        {result.saveDc !== null ? <DataItem label={t("saveDc")}>{result.saveDc}</DataItem> : null}
        {result.removeDc !== null ? <DataItem label={t("removeDc")}>{result.removeDc}</DataItem> : null}
        {result.identifyMargin !== null ? <DataItem label={t("identify")}>{t("identifyValue", { n: result.identifyMargin })}</DataItem> : null}
      </dl>
      {result.removeDc === null ? <p className="text-sm text-ink-faint">{t("noCasterLevel")}</p> : null}

      <CursedVariants variants={result.variants} />

      {result.rules.length > 0 ? (
        <section aria-labelledby="maldicion-reglas" className="flex flex-col gap-2">
          <h3 id="maldicion-reglas" className="font-semibold">{tr("rulesTitle")}</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {result.rules.map((r) => (
              <li key={r.code}>
                <span className="font-mono text-xs text-ink-faint">{r.code}</span> {r.name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
