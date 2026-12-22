"use client";

import type { MagicCraftResult, MundaneCraftResult } from "@/types/crafting";
import { CraftResult } from "../CraftResult";
import { MagicResult } from "../MagicResult";
import { PoisonSummary } from "../PoisonSummary";

/** El resultado de un pedido ya calculado (un diseño o un enlace compartido), como lo muestra el asistente. */
export function CalcResultView({ mundane, magic }: { mundane: MundaneCraftResult | null; magic: MagicCraftResult | null }) {
  return (
    <div className="flex flex-col gap-6">
      {mundane?.poison ? <PoisonSummary poison={mundane.poison} /> : null}
      {mundane ? <CraftResult result={mundane} /> : null}
      {magic ? <MagicResult result={magic} /> : null}
    </div>
  );
}
