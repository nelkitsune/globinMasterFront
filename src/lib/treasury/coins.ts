import type { Coins, CoinsInput, Denomination, Wallet } from "@/types/treasury";

/**
 * Formato y validación de monedas en el front. El cálculo de verdad (decimales, vuelto y
 * cambios) lo hace el backend, y la vista previa lo muestra antes de confirmar: acá solo se
 * avisa mientras se escribe.
 */

export const DENOMINATIONS: Denomination[] = ["PT", "PO", "PP", "PC"];

/** Decimales que admite cada moneda sin perder exactitud (1,5 PO = 1 PO y 5 PP). */
export const MAX_DECIMALS: Record<Denomination, number> = { PT: 3, PO: 2, PP: 1, PC: 0 };

export type CoinKey = keyof CoinsInput;

export const coinKey = (d: Denomination): CoinKey => d.toLowerCase() as CoinKey;

const NUMBER = /^\d{1,19}(?:[.,](\d{1,19}))?$/;

/** Error de una cantidad escrita, o null si está bien (o vacía). */
export function amountError(raw: string | undefined, d: Denomination): "format" | "decimals" | null {
  const text = (raw ?? "").trim();
  if (!text) return null;
  const match = NUMBER.exec(text);
  if (!match) return "format";
  const decimals = (match[1] ?? "").replace(/0+$/, "");
  return decimals.length > MAX_DECIMALS[d] ? "decimals" : null;
}

/** Si alguna cantidad tiene un valor distinto de cero (sin errores de formato). */
export function hasAmount(input: CoinsInput): boolean {
  return DENOMINATIONS.some((d) => {
    const v = (input[coinKey(d)] ?? "").trim();
    return v !== "" && amountError(v, d) === null && /[1-9]/.test(v);
  });
}

export function hasAmountErrors(input: CoinsInput): boolean {
  return DENOMINATIONS.some((d) => amountError(input[coinKey(d)], d) !== null);
}

/** Solo las cantidades escritas, con espacios recortados. */
export function cleanInput(input: CoinsInput): CoinsInput {
  const out: CoinsInput = {};
  for (const d of DENOMINATIONS) {
    const v = (input[coinKey(d)] ?? "").trim();
    if (v) out[coinKey(d)] = v;
  }
  return out;
}

export const coinValue = (c: Coins, d: Denomination): number => c[coinKey(d) as "pt" | "po" | "pp" | "pc"];

/** Denominaciones con monedas (o con variación), de mayor a menor. */
export function nonZeroParts(c: Coins): Array<{ d: Denomination; value: number }> {
  return DENOMINATIONS.map((d) => ({ d, value: coinValue(c, d) })).filter((p) => p.value !== 0);
}

/** Nombre del monedero: el del personaje o el del fondo. */
export function walletLabel(w: Pick<Wallet, "kind" | "characterName" | "name">): string {
  return (w.kind === "CHARACTER" ? w.characterName : w.name) ?? "";
}

const ZERO = BigInt(0);
const HUNDRED = BigInt(100);
const VALUE_CP: Record<Denomination, bigint> = { PT: BigInt(1000), PO: HUNDRED, PP: BigInt(10), PC: BigInt(1) };

/**
 * Valor en cobre calculado desde las monedas, con BigInt: `totalCp` puede pasar el entero
 * seguro de JavaScript (10¹⁵ PT son 10¹⁸ PC) y llegar redondeado.
 */
export function toCopper(c: Coins): bigint {
  return DENOMINATIONS.reduce((sum, d) => sum + BigInt(coinValue(c, d)) * VALUE_CP[d], ZERO);
}

export const isZeroCopper = (copper: bigint) => copper === ZERO;

/** El valor en piezas de oro, exacto: "175,55". Sin decimales si es un número entero de oro. */
export function formatGold(copper: bigint, locale: string): string {
  const negative = copper < ZERO;
  const abs = negative ? -copper : copper;
  const whole = new Intl.NumberFormat(locale).format(abs / HUNDRED);
  const cents = abs % HUNDRED;
  const decimalSep = new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === "decimal")?.value ?? ",";
  const text = cents === ZERO ? whole : `${whole}${decimalSep}${cents.toString().padStart(2, "0").replace(/0$/, "")}`;
  return negative ? `−${text}` : text;
}
