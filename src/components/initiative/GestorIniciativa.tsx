"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useIniciativaStore } from "@/store/useIniciativaStore";
import { Button, ConfirmDialog, EmptyState } from "@/components/ui";
import { AgregarCombatienteModal } from "./AgregarCombatienteModal";
import { FilaCombatiente } from "./FilaCombatiente";

/**
 * Gestor de iniciativa completo: barra de ronda/turno, acciones y lista ordenada.
 * Se usa en /iniciativa y en el detalle de campaña. `extraActions` permite sumar
 * acciones propias del contexto (por ejemplo, cargar personajes de la campaña).
 */
export function GestorIniciativa({ extraActions }: { extraActions?: ReactNode }) {
  const t = useTranslations("initiative");
  const lista = useIniciativaStore((s) => s.lista);
  const asalto = useIniciativaStore((s) => s.asalto);
  const lanzar = useIniciativaStore((s) => s.lanzarIniciativa);
  const avanzar = useIniciativaStore((s) => s.avanzarTurno);
  const limpiar = useIniciativaStore((s) => s.limpiarLista);
  const [agregarOpen, setAgregarOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const actual = lista.find((p) => p.actualmenteTurno);
  const tirado = lista.some((p) => p.iniciativaResultado !== undefined);

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Button icon="plus" onClick={() => setAgregarOpen(true)}>{t("add")}</Button>
        <Button variant="secondary" icon="dice" onClick={lanzar} disabled={lista.length === 0}>
          {tirado ? t("reroll") : t("rollInitiative")}
        </Button>
        {extraActions}
        {lista.length > 0 ? (
          <Button variant="ghost" icon="trash" onClick={() => setConfirmClear(true)} className="sm:ml-auto">
            {t("clear")}
          </Button>
        ) : null}
      </div>

      {lista.length > 0 ? (
        <div className="sticky top-16 z-20 -mx-4 mb-4 border-y border-line bg-parchment/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-card)] sm:border sm:bg-paper/95">
          <div className="flex items-center gap-4">
            <div className="tabular shrink-0 text-center">
              <p className="text-xs text-ink-faint">{t("round")}</p>
              <p className="font-display text-2xl font-bold leading-none">{asalto}</p>
            </div>
            <div className="min-w-0 flex-1 border-l border-line pl-4" aria-live="polite">
              <p className="text-xs text-ink-faint">{t("turnOf")}</p>
              <p className="truncate font-display text-xl font-bold">{actual?.nombre ?? t("rollToStart")}</p>
            </div>
            <Button size="lg" iconRight="skipForward" onClick={avanzar} className="shrink-0">
              <span className="hidden sm:inline">{t("nextTurn")}</span>
              <span className="sm:hidden">{t("next")}</span>
            </Button>
          </div>
        </div>
      ) : null}

      {lista.length === 0 ? (
        <EmptyState
          icon="swords"
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={<Button icon="plus" onClick={() => setAgregarOpen(true)}>{t("add")}</Button>}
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
