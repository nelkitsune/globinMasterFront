"use client";

import Link from "next/link";
import { Fragment } from "react";
import { useTranslations } from "next-intl";
import type { ClassExtra, ClassLevelRow, CodexClass, LevelLink } from "@/types/codex";

/** Ataque base con los ataques adicionales: +11/+6/+1. */
export function babText(bab: number): string {
  const out = [bab];
  while (out[out.length - 1] > 5) out.push(out[out.length - 1] - 5);
  return out.map((b) => `+${b}`).join("/");
}

/** Progresiones de PF1 (libro básico, tabla 3-1): ataque base y salvaciones por nivel. */
const BAB: Record<string, (l: number) => number> = { HIGH: (l) => l, MED: (l) => Math.floor((l * 3) / 4), LOW: (l) => Math.floor(l / 2) };
const SAVE: Record<string, (l: number) => number> = { HIGH: (l) => 2 + Math.floor(l / 2), LOW: (l) => Math.floor(l / 3) };
/** Las clases de prestigio (capítulo 11) tienen 10 niveles y otras salvaciones: (n+1)/2 y (n+1)/3. */
const PRESTIGE_SAVE: Record<string, (l: number) => number> = { HIGH: (l) => Math.floor((l + 1) / 2), LOW: (l) => Math.floor((l + 1) / 3) };

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Parte la columna "Especial" del libro ("Dote adicional, valentía +1") en tramos y enlaza cada uno con la
 * aptitud de la clase cuyo nombre lo encabeza ("Valentía" → "valentía +1"). Gana el nombre más largo; un
 * tramo sin aptitud queda como texto.
 */
export function linkSpecial(special: string, features: LevelLink[]): { text: string; id?: number }[] {
  const byName = [...new Map(features.filter((f) => f.name).map((f) => [fold(f.name!), f.id])).entries()].sort(
    (a, b) => b[0].length - a[0].length,
  );
  return special.split(/,\s*/).map((text) => {
    const t = fold(text);
    const hit = byName.find(([name]) => t === name || t.startsWith(`${name} `) || t.startsWith(`${name}(`));
    return hit ? { text, id: hit[1] } : { text };
  });
}

function spellCells(values: number[] | undefined, from: number, width: number, bonus: boolean) {
  return Array.from({ length: width }, (_, i) => {
    const v = values?.[i];
    if (v === undefined) return "—";
    return bonus && from + i > 0 ? `${v}+1` : String(v);
  });
}

/**
 * Tabla por nivel de la clase, como la del libro: ataque base, salvaciones, "Especial" (del libro en
 * español; si no, las aptitudes que la clase gana en cada nivel), columnas propias del monje y conjuros
 * al día. Los conjuros conocidos van en una segunda tabla, como en el libro.
 */
export function ClassTable({ cls, extra, abilityHref }: { cls: CodexClass; extra: ClassExtra; abilityHref: (id: number) => string }) {
  const t = useTranslations("codex.type");
  const rows = new Map<number, ClassLevelRow>(extra.levels.map((r) => [r.level, r]));
  const byLevel = new Map<number, LevelLink[]>();
  for (const f of extra.features) byLevel.set(f.level, [...(byLevel.get(f.level) ?? []), f]);
  const bookSpecial = extra.levels.some((r) => r.special);
  const prestige = cls.classType === "PRESTIGE";
  const progression = Boolean(
    cls.bab && cls.fort && cls.ref && cls.will && (cls.classType === "BASE" || cls.classType === "NPC" || prestige),
  );
  const save = prestige ? PRESTIGE_SAVE : SAVE;
  const levels = progression || extra.levels.length
    ? Array.from({ length: prestige ? 10 : 20 }, (_, i) => i + 1)
    : [...byLevel.keys()].sort((a, b) => a - b);
  const spellsNote = extra.levels.some((r) => r.spellsNote);
  if (!levels.length) return null;
  const monk = extra.levels.some((r) => r.monk);
  const dayFrom = extra.spellsPerDayFrom ?? 0;
  const dayWidth = Math.max(0, ...extra.levels.map((r) => r.spellsPerDay.length));
  const knownFrom = extra.spellsKnownFrom ?? 0;
  const knownWidth = Math.max(0, ...extra.levels.map((r) => r.spellsKnown.length));
  const domain = extra.bonusSlot === "DOMAIN";
  const ordinal = (n: number) => t("spellLevel", { n });
  const th = "py-1 pr-3 font-semibold";
  const td = "py-1.5 pr-3 tabular-nums";

  const special = (level: number) => {
    const row = rows.get(level);
    if (bookSpecial) {
      if (!row?.special) return null;
      return linkSpecial(row.special, extra.features).map((part, i) => (
        <Fragment key={i}>
          {i ? ", " : null}
          {part.id ? (
            <Link href={abilityHref(part.id)} className="text-moss-700 underline-offset-2 hover:underline">{part.text}</Link>
          ) : (
            part.text
          )}
        </Fragment>
      ));
    }
    return (byLevel.get(level) ?? []).map((f, i) => (
      <span key={f.id}>
        {i ? ", " : null}
        <Link href={abilityHref(f.id)} className="text-moss-700 underline-offset-2 hover:underline">{f.name}</Link>
      </span>
    ));
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{t("progression")}</caption>
          <thead className="text-xs uppercase tracking-wide text-ink-faint">
            {dayWidth ? (
              <tr>
                <td colSpan={(progression ? 5 : 1) + 1 + (monk ? 4 : 0)} />
                <th scope="colgroup" colSpan={dayWidth} className="py-1 text-center">{t("spellsPerDay")}</th>
              </tr>
            ) : null}
            <tr>
              <th scope="col" className={th}>{t("level")}</th>
              {progression ? (
                <>
                  <th scope="col" className={th}>{t("babShort")}</th>
                  <th scope="col" className={th}>{t("fort")}</th>
                  <th scope="col" className={th}>{t("ref")}</th>
                  <th scope="col" className={th}>{t("will")}</th>
                </>
              ) : null}
              <th scope="col" className={th}>{t("special")}</th>
              {monk ? (
                <>
                  <th scope="col" className={th}>{t("monk.flurry")}</th>
                  <th scope="col" className={th}>{t("monk.unarmed")}</th>
                  <th scope="col" className={th}>{t("monk.ac")}</th>
                  <th scope="col" className={th}>{t("monk.fastMovement")}</th>
                </>
              ) : null}
              {spellsNote ? <th scope="col" className={th}>{t("spellsPerDay")}</th> : null}
              {Array.from({ length: dayWidth }, (_, i) => (
                <th key={i} scope="col" className={`${th} text-center`}>{ordinal(dayFrom + i)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {levels.map((l) => {
              const row = rows.get(l);
              return (
                <tr key={l} className="border-t border-line align-top">
                  <th scope="row" className="py-1.5 pr-3 font-semibold">{l}</th>
                  {progression ? (
                    <>
                      <td className={td}>{babText(BAB[cls.bab!](l))}</td>
                      <td className={td}>+{save[cls.fort!](l)}</td>
                      <td className={td}>+{save[cls.ref!](l)}</td>
                      <td className={td}>+{save[cls.will!](l)}</td>
                    </>
                  ) : null}
                  <td className="py-1.5 pr-3">{special(l)}</td>
                  {monk ? (
                    <>
                      <td className={td}>{row?.monk?.flurry}</td>
                      <td className={td}>{row?.monk?.unarmedDamage}</td>
                      <td className={td}>{row?.monk ? `+${row.monk.acBonus}` : null}</td>
                      <td className={td}>{row?.monk ? t("monk.feet", { ft: row.monk.fastMovementFt, m: Math.round(row.monk.fastMovementFt * 0.3) }) : null}</td>
                    </>
                  ) : null}
                  {spellsNote ? <td className="py-1.5 pr-3">{row?.spellsNote ?? "—"}</td> : null}
                  {spellCells(row?.spellsPerDay, dayFrom, dayWidth, domain).map((v, i) => (
                    <td key={i} className={`${td} text-center`}>{v}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {monk ? <p className="mt-2 text-xs text-ink-soft">{t("monk.note")}</p> : null}
      {domain ? <p className="mt-2 text-xs text-ink-soft">{t("domainSlot")}</p> : null}
      {knownWidth ? (
        <div className="mt-6 overflow-x-auto">
          <h3 className="mb-2 font-semibold">{t("spellsKnown")}</h3>
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-ink-faint">
              <tr>
                <th scope="col" className={th}>{t("level")}</th>
                {Array.from({ length: knownWidth }, (_, i) => (
                  <th key={i} scope="col" className={`${th} text-center`}>{ordinal(knownFrom + i)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {extra.levels.filter((r) => r.spellsKnown.length).map((r) => (
                <tr key={r.level} className="border-t border-line">
                  <th scope="row" className="py-1.5 pr-3 font-semibold">{r.level}</th>
                  {spellCells(r.spellsKnown, knownFrom, knownWidth, false).map((v, i) => (
                    <td key={i} className={`${td} text-center`}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
