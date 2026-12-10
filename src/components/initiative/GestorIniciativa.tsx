"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { Button, ConfirmDialog, EmptyState } from "@/components/ui";
import { AgregarCombatienteModal } from "./AgregarCombatienteModal";
import { FilaCombatiente } from "./FilaCombatiente";
import { useIniciativa, useIniciativaReadOnly } from "./IniciativaContext";

type Props = {
  /** Dentro de una ventana flotante o independiente: la barra de turno se pega arriba de la ventana. */
  embedded?: boolean;
  /** Acciones propias del contexto (por ejemplo, "Empezar de cero" en una campaña). */
  extraActions?: ReactNode;
  /** Línea de estado (por ejemplo, "Guardado"). */
  status?: ReactNode;
};

/**
 * Gestor de iniciativa completo: barra de ronda/turno, acciones y lista ordenada. Muestra el combate
 * del IniciativaProvider que lo envuelve (el local si no hay ninguno). Usa container queries: se
 * acomoda al ancho de la página o de la ventana donde está, no al de la pantalla.
 */
export function GestorIniciativa({ embedded = false, extraActions, status }: Props) {
  const t = useTranslations("initiative");
  const lista = useIniciativa((s) => s.lista);
  const asalto = useIniciativa((s) => s.asalto);
  const lanzar = useIniciativa((s) => s.lanzarIniciativa);
  const avanzar = useIniciativa((s) => s.avanzarTurno);
  const limpiar = useIniciativa((s) => s.limpiarLista);
  const readOnly = useIniciativaReadOnly();
  const [agregarOpen, setAgregarOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const actual = lista.find((p) => p.actualmenteTurno);
  const tirado = lista.some((p) => p.iniciativaResultado !== undefined);

  return (
    <div className="@container">
      {readOnly ? null : (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Button icon="plus" onClick={() => setAgregarOpen(true)}>{t("add")}</Button>
          <Button variant="secondary" icon="dice" onClick={lanzar} disabled={lista.length === 0}>
            {tirado ? t("reroll") : t("rollInitiative")}
          </Button>
          {lista.length > 0 ? (
            <Button variant="ghost" icon="trash" onClick={() => setConfirmClear(true)}>
              {t("clear")}
            </Button>
          ) : null}
          {extraActions ? <div className="flex flex-wrap gap-2 @xl:ml-auto">{extraActions}</div> : null}
        </div>
      )}
      {status ? <div className="mb-3">{status}</div> : null}

      {lista.length > 0 ? (
        <div
          className={cn(
            "sticky mb-4 border-line px-4 py-3 backdrop-blur",
            embedded
              ? "top-0 z-10 rounded-[var(--radius-card)] border bg-paper/95"
              : "top-16 z-20 -mx-4 border-y bg-parchment/95 sm:mx-0 sm:rounded-[var(--radius-card)] sm:border sm:bg-paper/95"
          )}
        >
          <div className="flex items-center gap-4">
            <div className="tabular shrink-0 text-center">
              <p className="text-xs text-ink-faint">{t("round")}</p>
              <p className="font-display text-2xl font-bold leading-none">{asalto}</p>
            </div>
            <div className="min-w-0 flex-1 border-l border-line pl-4" aria-live="polite">
              <p className="text-xs text-ink-faint">{t("turnOf")}</p>
              <p className="truncate font-display text-xl font-bold">{actual?.nombre ?? t("rollToStart")}</p>
            </div>
            {readOnly ? null : (
              <Button size="lg" iconRight="skipForward" onClick={avanzar} className="shrink-0">
                <span className="hidden @md:inline">{t("nextTurn")}</span>
                <span className="@md:hidden">{t("next")}</span>
              </Button>
            )}
          </div>
        </div>
      ) : null}

      {lista.length === 0 ? (
        <EmptyState
          icon="swords"
          headingLevel={embedded ? 3 : undefined}
          title={t("emptyTitle")}
          description={readOnly ? undefined : t("emptyDescription")}
          action={readOnly ? undefined : <Button icon="plus" onClick={() => setAgregarOpen(true)}>{t("add")}</Button>}
        />
      ) : (
        <ol className="flex flex-col gap-2" aria-label={t("order")}>
          {lista.map((c, i) => (
            <FilaCombatiente key={c.id} c={c} posicion={i} total={lista.length} />
          ))}
        </ol>
      )}

      <AgregarCombatienteModal open={agregarOpen} onClose={() => setAgregarOpen(false)} />
      <ConfirmDialog
        open={confirmClear}
        title={t("clearTitle")}
        description={t("clearDescription")}
        confirmLabel={t("clear")}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          limpiar();
          setConfirmClear(false);
        }}
      />
    </div>
  );
}
