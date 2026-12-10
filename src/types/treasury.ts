/** Tesorería de campaña (V58). Los tipos reflejan los DTOs de `treasury/dto` del backend. */

export type Denomination = "PT" | "PO" | "PP" | "PC";
export type WalletKind = "CHARACTER" | "ENTITY";
export type WalletVisibility = "PRIVATE" | "PARTY";
export type MovementType = "DEPOSIT" | "WITHDRAWAL" | "TRANSFER" | "EXCHANGE" | "ADJUSTMENT" | "CORRECTION" | "THEFT";

/** Monedas por denominación (en una variación, con signo) y su valor en cobre. */
export type Coins = { pt: number; po: number; pp: number; pc: number; totalCp: number };

/** Lo que escribe el usuario: un decimal por denominación, como texto ("175,5"). */
export type CoinsInput = { pt?: string; po?: string; pp?: string; pc?: string };

export type Wallet = {
  id: number;
  kind: WalletKind;
  characterId: number | null;
  characterName: string | null;
  npc: boolean;
  playerUsername: string | null;
  name: string | null;
  description: string | null;
  visibility: WalletVisibility;
  playersCanDeposit: boolean;
  playersCanWithdraw: boolean;
  /** null si quien mira no puede ver el saldo. */
  balance: Coins | null;
  mine: boolean;
  frozen: boolean;
  active: boolean;
  version: number;
  updatedAt: string;
  canOperate: boolean;
  canTransferOut: boolean;
  canDepositFromMine: boolean;
  canWithdrawToMine: boolean;
  canEditVisibility: boolean;
  canManage: boolean;
  canSeeHistory: boolean;
};

export type TransferTarget = { walletId: number; kind: WalletKind; label: string; mine: boolean };

export type TreasurySummary = {
  campaignId: number;
  viewerIsDm: boolean;
  readOnly: boolean;
  settings: { playersCanTransfer: boolean };
  characterWallets: Wallet[];
  entityWallets: Wallet[];
  transferTargets: TransferTarget[];
  visibleTotal: Coins;
};

/** Origen o destino. `hidden`: un PNJ que el jugador no ve (sin id ni nombre). */
export type WalletRef = { walletId: number | null; kind: WalletKind; label: string | null; hidden: boolean };

export type MovementEntry = { walletId: number; delta: Coins; balanceAfter: Coins };

export type Movement = {
  id: number;
  type: MovementType;
  createdAt: string;
  description: string | null;
  amountCp: number;
  requested: Coins;
  exchangeFrom: Denomination | null;
  exchangeTo: Denomination | null;
  /** null si el autor se dio de baja. */
  actorUsername: string | null;
  actorIsMe: boolean;
  source: WalletRef | null;
  target: WalletRef | null;
  correctsMovementId: number | null;
  correctedByMovementId: number | null;
  /** Solo los asientos de los monederos cuyo saldo puede ver quien mira. */
  entries: MovementEntry[];
  canCorrect: boolean;
  /** Solo para el director: oculto para los jugadores y todavía sin revelar. */
  concealed: boolean;
  revealedAt: string | null;
  /** Solo en un robo y solo para el director. Sin tirada, `dc` y `perception` son null. */
  theft: { dc: number | null; perception: number | null; noticed: boolean } | null;
};

export type MovementRequest = {
  type: Exclude<MovementType, "CORRECTION">;
  sourceWalletId?: number | null;
  targetWalletId?: number | null;
  coins?: CoinsInput;
  exchangeFrom?: Denomination;
  exchangeTo?: Denomination;
  /** Entero; vacío = todas las monedas de `exchangeFrom`. */
  exchangeAmount?: string;
  description?: string;
  /** Solo en un robo: la CD del ladrón y el resultado de Percepción del jugador. */
  perception?: { dc: number; result: number };
};

export type MovementPreview = {
  type: MovementType;
  requested: Coins;
  received: Coins | null;
  exchangeTo: Denomination | null;
  wallets: Array<{ walletId: number; label: string | null; before: Coins; after: Coins; delta: Coins }>;
  /** Solo en un robo: si el jugador se daría cuenta. */
  noticed: boolean | null;
};

export type EntityWalletRequest = {
  name: string;
  description?: string;
  visibility?: WalletVisibility;
  playersCanDeposit?: boolean;
  playersCanWithdraw?: boolean;
};

export type MovementFilter = {
  walletId?: number;
  characterId?: number;
  type?: MovementType;
  /** ISO 8601. */
  from?: string;
  to?: string;
  before?: number | null;
  limit?: number;
};
