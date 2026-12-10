"use client";

import { useLocale, useTranslations } from "next-intl";
import type { DiceRoll, RollPart, RollResult } from "@/types/dice";
import { Badge, Icon } from "@/components/ui";
import { cn } from "@/lib/cn";

const signed = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);

/** Un término del desglose: los dados con su valor (los descartados, tachados) y los sumandos. */
function Part({ part, first }: { part: RollPart; first: boolean }) {
  const t = useTranslations("dice");
  if (part.kind === "DICE") {
    const negative = part.value < 0;
    return (
      <span className="inline-flex flex-wrap items-center gap-1">
        {!first || negative ? <span aria-hidden="true">{negative ? "−" : "+"}</span> : null}
        <span className="font-semibold">
          {part.count}d{part.sides}
          {part.keep ? `${part.keep}${part.keepCount}` : ""}
        </span>
        <span className="inline-flex flex-wrap gap-1">
          {(part.rolls ?? []).map((v, i) => {
            const kept = part.kept?.[i] ?? true;
            return (
              <span
                key={i}
                className={cn(
                  "tabular inline-flex min-w-7 items-center justify-center rounded border px-1 text-sm",
                  kept ? "border-line-strong bg-paper text-ink" : "border-line bg-parchment text-ink-faint line-through"
                )}
              >
                {v}
                {kept ? null : <span className="sr-only"> ({t("discarded")})</span>}
              </span>
            );
          })}
        </span>
      </span>
    );
  }
  return (
    <span className="tabular">
      {first && part.value >= 0 ? part.value : signed(part.value)}
      {part.label ? <span className="text-ink-faint"> {part.label}</span> : null}
    </span>
  );
}

function ResultRow({ result, group }: { result: RollResult; group: boolean }) {
  const t = useTranslations("dice");
  const name = result.hiddenCharacter ? t("hiddenCharacter") : result.targetName;
  return (
    <li className={cn("flex items-start gap-3", group && "border-t border-line pt-2 first:border-t-0 first:pt-0")}>
      <div className="min-w-0 flex-1">
        {name ? (
          <p className={cn("font-semibold", result.hiddenCharacter && "italic text-ink-faint")}>
            {result.hiddenCharacter ? <Icon name="eyeOff" size={14} className="mr-1 inline" /> : null}
            {name}
          </p>
        ) : null}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
          {result.breakdown.map((p, i) => <Part key={i} part={p} first={i === 0} />)}
        </p>
        {result.attributeMissing ? <p className="text-xs text-ink-faint">{t("attributeMissing")}</p> : null}
      </div>
      <p className="tabular shrink-0 font-display text-3xl font-bold leading-none text-moss-800">
        <span className="sr-only">{t("total")}: </span>
        {result.total}
      </p>
    </li>
  );
}

/** Una tirada del historial: situación, distintivos, autor, hora y uno o varios resultados. */
export function RollCard({ roll }: { roll: DiceRoll }) {
  const t = useTranslations("dice");
  const locale = useLocale();
  const group = roll.kind === "GROUP";
  const when = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "medium" }).format(new Date(roll.createdAt));
  const title = roll.label ?? (group ? t("groupRoll") : roll.baseFormula);

  return (
    <article
      aria-label={title}
      className={cn(
        "rounded-[var(--radius-card)] border bg-paper p-3",
        roll.visibility === "SECRET" ? "border-blood/40 bg-blood/5" : "border-line"
      )}
    >
      <header className="mb-2 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <h3 className="font-semibold">{title}</h3>
          <p className="text-xs text-ink-faint">
            {roll.authorUsername ? `${roll.authorUsername} · ` : ""}
            <time dateTime={roll.createdAt}>{when}</time>
            {group ? ` · ${roll.baseFormula}${roll.attributeName ? ` + ${roll.attributeName}` : ""}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {roll.visibility === "SECRET" ? (
            <Badge tone="blood"><Icon name="lock" size={12} className="mr-1" />{t("visibility.SECRET")}</Badge>
          ) : (
            <Badge tone={roll.visibility === "PUBLIC" ? "moss" : "neutral"}>{t(`visibility.${roll.visibility}`)}</Badge>
          )}
          {group ? <Badge>{t("groupBadge", { n: roll.results.length })}</Badge> : null}
          {roll.encounterRound != null ? <Badge tone="brass">{t("roundBadge", { n: roll.encounterRound })}</Badge> : null}
        </div>
      </header>
      <ul className="flex flex-col gap-2">
        {roll.results.map((r, i) => <ResultRow key={i} result={r} group={group} />)}
      </ul>
    </article>
  );
}
