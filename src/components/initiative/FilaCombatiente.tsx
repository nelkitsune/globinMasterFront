"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import type { Combatiente, TipoCombatiente } from "@/store/useIniciativaStore";
import { useIniciativa, useIniciativaReadOnly } from "./IniciativaContext";
import { IconButton } from "@/components/ui";

/** Color de cada tipo; el texto corto está en initiative.shortTypes.<tipo>. */
const TIPO_DOT: Record<TipoCombatiente, string> = {
  pj: "bg-moss-600",
  "npc-aliado": "bg-moss-300",
  "npc-neutral": "bg-line-strong",
  "npc-enemigo": "bg-blood",
};

function HpControl({ c }: { c: Combatiente }) {
  const t = useTranslations("initiative");
  const editarVida = useIniciativa((s) => s.editarVida);
  const readOnly = useIniciativaReadOnly();
  const [value, setValue] = useState(String(c.hp));
  useEffect(() => setValue(String(c.hp)), [c.hp]);

  const commit = () => {
    const n = Number.parseInt(value, 10);
    if (Number.isFinite(n)) editarVida(c.id, n);
    else setValue(String(c.hp));
  };

  const max = c.hpMax ?? c.hp;
  const ratio = max > 0 ? Math.max(0, Math.min(1, c.hp / max)) : 0;
  const barColor = ratio > 0.5 ? "bg-moss-500" : ratio > 0.25 ? "bg-brass" : "bg-blood";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1">
        <IconButton icon="chevronDown" size="sm" label={t("hpMinus", { name: c.nombre })} disabled={readOnly} onClick={() => editarVida(c.id, c.hp - 1)} />
        <input
          type="number"
          inputMode="numeric"
          value={value}
          readOnly={readOnly}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") setValue(String(c.hp));
          }}
          aria-label={t("hpOf", { name: c.nombre })}
          className="tabular h-8 w-14 rounded-[var(--radius-control)] border border-line-strong bg-vellum text-center font-semibold focus:border-moss-500 focus:outline-none focus:ring-2 focus:ring-moss-200"
        />
        <span className="tabular w-10 text-sm text-ink-faint">/ {max}</span>
        <IconButton icon="chevronUp" size="sm" label={t("hpPlus", { name: c.nombre })} disabled={readOnly} onClick={() => editarVida(c.id, c.hp + 1)} />
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-parchment" aria-hidden="true">
        <div className={cn("h-full rounded-full transition-[width] duration-300", barColor)} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

export function FilaCombatiente({ c, posicion, total }: { c: Combatiente; posicion: number; total: number }) {
  const t = useTranslations("initiative");
  const moverArriba = useIniciativa((s) => s.moverArriba);
  const moverAbajo = useIniciativa((s) => s.moverAbajo);
  const alternarDerribado = useIniciativa((s) => s.alternarDerribado);
  const eliminar = useIniciativa((s) => s.eliminarDeLista);
  const readOnly = useIniciativaReadOnly();
  const tipoKey: TipoCombatiente = c.tipo in TIPO_DOT ? c.tipo : "npc-neutral";
  const estados = Array.isArray(c.estados) ? c.estados.join(", ") : c.estados;

  return (
    <li
      aria-current={c.actualmenteTurno ? "step" : undefined}
      className={cn(
        "grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-3 rounded-[var(--radius-card)] border px-3 py-3 transition-colors @xl:px-4",
        "@3xl:grid-cols-[auto_minmax(0,1fr)_14rem_auto]",
        c.actualmenteTurno ? "border-brass/60 bg-brass-soft" : "border-line bg-paper",
        c.derribado && "opacity-60"
      )}
    >
      <span
        className={cn(
          "tabular flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-full font-bold leading-none",
          c.actualmenteTurno ? "bg-brass-deep text-vellum" : "bg-parchment text-ink-soft"
        )}
        title={c.iniciativaResultado !== undefined ? t("roll", { value: c.iniciativaResultado }) : t("noRoll")}
      >
        <span className="text-lg">{c.iniciativaResultado ?? "–"}</span>
      </span>

      <div className="min-w-0">
        <p className={cn("truncate font-display text-lg font-bold", c.derribado && "line-through")}>{c.nombre}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-faint">
          <span className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", TIPO_DOT[tipoKey])} aria-hidden="true" />
            {t(`shortTypes.${tipoKey}`)}
          </span>
          <span className="tabular">{t("mod", { value: c.iniciativa >= 0 ? `+${c.iniciativa}` : String(c.iniciativa) })}</span>
          {c.derribado ? <span className="font-semibold text-blood">{t("down")}</span> : null}
          {estados ? <span>{estados}</span> : null}
        </p>
      </div>

      <div className="col-span-3 row-start-2 @3xl:col-span-1 @3xl:row-start-auto">
        <HpControl c={c} />
      </div>

      <div className="col-start-3 row-start-1 flex items-center gap-0.5 @3xl:col-start-auto @3xl:row-start-auto">
        <IconButton icon="arrowUp" size="sm" label={t("moveUp", { name: c.nombre })} disabled={readOnly || posicion === 0} onClick={() => moverArriba(c.id)} />
        <IconButton icon="arrowDown" size="sm" label={t("moveDown", { name: c.nombre })} disabled={readOnly || posicion === total - 1} onClick={() => moverAbajo(c.id)} />
        <IconButton
          icon={c.derribado ? "heart" : "x"}
          size="sm"
          label={c.derribado ? t("revive", { name: c.nombre }) : t("knockOut", { name: c.nombre })}
          disabled={readOnly}
          onClick={() => alternarDerribado(c.id)}
        />
        <IconButton icon="trash" size="sm" variant="danger" label={t("remove", { name: c.nombre })} disabled={readOnly} onClick={() => eliminar(c.id)} />
      </div>
    </li>
  );
}
