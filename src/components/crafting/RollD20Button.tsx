"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { rollGeneral } from "@/api/diceApi";
import { getErrorMessage } from "@/lib/errors";
import { Button, toast } from "@/components/ui";

/**
 * «Tirar d20» de los asistentes de fabricación: el dado lo tira el servidor (`POST /api/dice/roll`, con su
 * límite por IP) y se guarda en el campo. El cálculo sigue sumando el bonificador y comparando con la CD;
 * recalcular no vuelve a tirar. Con sesión, la tirada queda también en el historial de tiradas.
 */
export function RollD20Button({ onRolled }: { onRolled: (d20: number) => void }) {
  const t = useTranslations("crafting.conditions");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<number | null>(null);

  const roll = async () => {
    setBusy(true);
    try {
      const res = await rollGeneral({ formula: "1d20", label: t("rollLabel") });
      const total = res.results[0]?.total;
      if (typeof total !== "number" || total < 1 || total > 20) throw new Error(t("rollFailed"));
      setLast(total);
      onRolled(total);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="secondary" size="sm" loading={busy} onClick={roll}>
        {t("rollD20")}
      </Button>
      <span aria-live="polite" className="text-sm text-ink-soft">
        {last !== null ? t("rolled", { n: last }) : null}
      </span>
    </div>
  );
}
