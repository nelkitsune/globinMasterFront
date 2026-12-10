import type { Coins, TreasurySummary, Wallet } from "@/types/treasury";

export const coins = (over: Partial<Coins> = {}): Coins => {
  const c = { pt: 0, po: 0, pp: 0, pc: 0, ...over };
  return { ...c, totalCp: over.totalCp ?? c.pt * 1000 + c.po * 100 + c.pp * 10 + c.pc };
};

export const wallet = (over: Partial<Wallet> = {}): Wallet => ({
  id: 1,
  kind: "CHARACTER",
  characterId: 10,
  characterName: "Brena",
  npc: false,
  playerUsername: "jugadora",
  name: null,
  description: null,
  visibility: "PRIVATE",
  playersCanDeposit: false,
  playersCanWithdraw: false,
  balance: coins({ po: 100 }),
  mine: false,
  frozen: false,
  active: true,
  version: 0,
  updatedAt: "2026-12-10T10:00:00Z",
  canOperate: false,
  canTransferOut: false,
  canDepositFromMine: false,
  canWithdrawToMine: false,
  canEditVisibility: false,
  canManage: false,
  canSeeHistory: false,
  ...over,
});

export const summary = (over: Partial<TreasurySummary> = {}): TreasurySummary => ({
  campaignId: 7,
  viewerIsDm: false,
  readOnly: false,
  settings: { playersCanTransfer: false },
  characterWallets: [],
  entityWallets: [],
  transferTargets: [],
  visibleTotal: coins(),
  ...over,
});
