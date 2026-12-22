"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { calculateMagic, calculateMundane, getMagicOptions, getMundaneOptions, rollCurse } from "@/api/craftingApi";
import {
  calculateRulesetMagic,
  calculateRulesetMundane,
  getRulesetMagicOptions,
  getRulesetMundaneOptions,
  rollRulesetCurse,
} from "@/api/craftingRulesetsApi";
import type { EditionCode } from "@/types/content";
import type {
  CurseRequest,
  CurseResult,
  MagicCraftOptions,
  MagicCraftRequest,
  MagicCraftResult,
  MundaneCraftOptions,
  MundaneCraftRequest,
  MundaneCraftResult,
} from "@/types/crafting";

/** Lo que piden los asistentes de fabricación: las reglas oficiales o las de un conjunto personalizado. */
export interface CraftingApi {
  /** El conjunto personalizado (null = las reglas oficiales). */
  rulesetId: number | null;
  getMundaneOptions: (edition?: EditionCode) => Promise<MundaneCraftOptions>;
  calculateMundane: (body: MundaneCraftRequest) => Promise<MundaneCraftResult>;
  getMagicOptions: (edition?: EditionCode) => Promise<MagicCraftOptions>;
  calculateMagic: (body: MagicCraftRequest) => Promise<MagicCraftResult>;
  rollCurse: (body: CurseRequest) => Promise<CurseResult>;
}

// Funciones que llaman a las del módulo al usarse (así los tests que lo simulan siguen viendo las llamadas).
const OFFICIAL: CraftingApi = {
  rulesetId: null,
  getMundaneOptions: (edition) => getMundaneOptions(edition),
  calculateMundane: (body) => calculateMundane(body),
  getMagicOptions: (edition) => getMagicOptions(edition),
  calculateMagic: (body) => calculateMagic(body),
  rollCurse: (body) => rollCurse(body),
};

const CraftingApiContext = createContext<CraftingApi>(OFFICIAL);

/** Los asistentes de adentro calculan con el conjunto `rulesetId` (null = las reglas oficiales). */
export function RulesetApiProvider({ rulesetId, children }: { rulesetId: number | null; children: ReactNode }) {
  const value = useMemo<CraftingApi>(() => rulesetId === null ? OFFICIAL : {
    rulesetId,
    getMundaneOptions: () => getRulesetMundaneOptions(rulesetId),
    calculateMundane: (body) => calculateRulesetMundane(rulesetId, body),
    getMagicOptions: () => getRulesetMagicOptions(rulesetId),
    calculateMagic: (body) => calculateRulesetMagic(rulesetId, body),
    rollCurse: (body) => rollRulesetCurse(rulesetId, body),
  }, [rulesetId]);
  return <CraftingApiContext.Provider value={value}>{children}</CraftingApiContext.Provider>;
}

export const useCraftingApi = (): CraftingApi => useContext(CraftingApiContext);
