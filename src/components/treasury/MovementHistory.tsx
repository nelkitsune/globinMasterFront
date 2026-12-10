"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { INTL_TAG, type AppLocale } from "@/i18n/config";
import { listMovements, MOVEMENT_PAGE_SIZE, revealMovement } from "@/api/treasuryApi";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, Icon, Input, Select, Skeleton, toast, type IconName } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { walletLabel } from "@/lib/treasury/coins";
import type { Coins, Movement, MovementFilter, MovementType, TreasurySummary, WalletRef } from "@/types/treasury";
import { CoinDisplay } from "./CoinDisplay";
import { CorrectionDialog } from "./CorrectionDialog";

const TYPES: MovementType[] = ["DEPOSIT", "WITHDRAWAL", "TRANSFER", "EXCHANGE", "ADJUSTMENT", "CORRECTION", "THEFT"];

const ICON: Record<MovementType, IconName> = {
  DEPOSIT: "plus",
  WITHDRAWAL: "minus",
  TRANSFER: "arrowRightLeft",
  EXCHANGE: "refresh",
  ADJUSTMENT: "edit",
  CORRECTION: "undo",
  THEFT: "eyeOff",
};

/** "2026-12-10" (input date, hora local) → ISO; `nextDay` para el límite exclusivo "hasta". */
function dayToIso(day: string, nextDay = false): string | undefined {
  if (!day) return undefined;
  const d = new Date(`${day}T00:00:00`);
  if (Number.isNaN(d.getTime())) return undefined;
  if (nextDay) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

/** Solo la parte positiva de una variación: lo que se recibió en un cambio de monedas. */
const received = (delta: Coins): Coins => {
  const pos = (n: number) => Math.max(n, 0);
  return { pt: pos(delta.pt), po: pos(delta.po), pp: pos(delta.pp), pc: pos(delta.pc), totalCp: 0 };
};

type Props = {
  campaignId: number;
  summary: TreasurySummary;
  /** Fija el historial a un monedero (vista del monedero). */
  walletId?: number;
  /** Cambia después de una operación propia: vuelve a cargar desde cero. */
  refreshKey: number;
  /** Cambia con un evento en tiempo real: recarga la primera página y conserva las ya cargadas con "Ver más". */
  liveKey?: number;
  /** Después de una corrección (para recargar los saldos). */
  onChanged: () => void;
  headingLevel?: 2 | 3;
};

export function MovementHistory({ campaignId, summary, walletId, refreshKey, liveKey = 0, onChanged, headingLevel = 2 }: Props) {
  const t = useTranslations("treasury.history");
  const tType = useTranslations("treasury.types");
  const [type, setType] = useState<MovementType | "">("");
  const [wallet, setWallet] = useState<string>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const Heading = headingLevel === 2 ? "h2" : "h3";

  const walletOptions = useMemo(
    () => [...summary.characterWallets, ...summary.entityWallets].filter((w) => w.canSeeHistory),
    [summary]
  );

  const filter: MovementFilter = {
    walletId: walletId ?? (wallet ? Number(wallet) : undefined),
    type: type || undefined,
    from: dayToIso(from),
    to: dayToIso(to, true),
  };
  const filterKey = JSON.stringify(filter);
  const rangeError = from && to && from > to ? t("rangeError") : null;

  return (
    <section aria-labelledby="treasury-history-title">
      <Heading id="treasury-history-title" className="mb-3 text-xl font-semibold">{t("title")}</Heading>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t("type")}>
          {(p) => (
            <Select id={p.id} value={type} onChange={(e) => setType(e.target.value as MovementType | "")}>
              <option value="">{t("allTypes")}</option>
              {TYPES.map((x) => <option key={x} value={x}>{tType(x)}</option>)}
            </Select>
          )}
        </Field>
        {walletId == null ? (
          <Field label={t("wallet")}>
            {(p) => (
              <Select id={p.id} value={wallet} onChange={(e) => setWallet(e.target.value)}>
                <option value="">{t("allWallets")}</option>
                {walletOptions.map((w) => <option key={w.id} value={w.id}>{walletLabel(w)}</option>)}
              </Select>
            )}
          </Field>
        ) : null}
        <Field label={t("from")}>
          {(p) => <Input id={p.id} type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}
        </Field>
        <Field label={t("to")} error={rangeError}>
          {(p) => <Input id={p.id} type="date" aria-describedby={p.describedBy} invalid={p.invalid} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />}
        </Field>
      </div>
      {rangeError ? null : (
        <MovementList key={`${filterKey}-${refreshKey}`} campaignId={campaignId} filter={filter} readOnly={summary.readOnly} liveKey={liveKey} onChanged={onChanged} />
      )}
    </section>
  );
}

type ListProps = { campaignId: number; filter: MovementFilter; readOnly: boolean; liveKey: number; onChanged: () => void };

function MovementList({ campaignId, filter, readOnly, liveKey, onChanged }: ListProps) {
  const t = useTranslations("treasury.history");
  const first = useAsync(() => listMovements(campaignId, filter), [campaignId]);
  const [older, setOlder] = useState<Movement[]>([]);
  const seenLiveKey = useRef(liveKey);
  const { reload } = first;

  // Evento en tiempo real: solo la primera página. Lo ya cargado con "Ver más" se conserva.
  useEffect(() => {
    if (liveKey === seenLiveKey.current) return;
    seenLiveKey.current = liveKey;
    reload();
  }, [liveKey, reload]);

  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const [correcting, setCorrecting] = useState<Movement | null>(null);
  const [revealing, setRevealing] = useState<Movement | null>(null);
  const [revealBusy, setRevealBusy] = useState(false);

  // Después de recargar la primera página, lo que se había cargado antes (la primera página vieja
  // y "Ver más") sigue debajo. Si llegaron tantos movimientos que la página nueva no alcanza a lo
  // anterior, quedaría un hueco en el medio: se descarta lo viejo y se vuelve a paginar. Se ajusta
  // durante el render (no en un efecto) para que no se vea un instante sin los movimientos viejos.
  const [seenFirst, setSeenFirst] = useState(first.data);
  if (first.data !== seenFirst) {
    setSeenFirst(first.data);
    const next = first.data;
    if (seenFirst && next && next.length > 0 && older.length > 0) {
      const lastId = next[next.length - 1].id;
      if (seenFirst.length > 0 && lastId > seenFirst[0].id) {
        setOlder([]);
        setExhausted(false);
      } else {
        setOlder([...seenFirst, ...older].filter((m) => m.id < lastId));
      }
    }
  }

  if (first.loading && !first.data) {
    return <div className="flex flex-col gap-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>;
  }
  if (first.error) return <ErrorState message={first.error} onRetry={first.reload} />;

  const firstIds = new Set((first.data ?? []).map((m) => m.id));
  const items = [...(first.data ?? []), ...older.filter((m) => !firstIds.has(m.id))];
  if (items.length === 0) return <EmptyState icon="coins" title={t("emptyTitle")} description={t("emptyDescription")} headingLevel={3} />;

  const hasMore = !exhausted && (first.data?.length ?? 0) === MOVEMENT_PAGE_SIZE;

  const loadMore = async () => {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await listMovements(campaignId, { ...filter, before: items[items.length - 1].id });
      setOlder((prev) => [...prev, ...page]);
      if (page.length < MOVEMENT_PAGE_SIZE) setExhausted(true);
    } catch (err) {
      setMoreError(getErrorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <>
      <ol className="flex flex-col gap-2.5">
        {items.map((m) => (
          <MovementItem
            key={m.id}
            movement={m}
            onCorrect={!readOnly && m.canCorrect ? () => setCorrecting(m) : undefined}
            onReveal={!readOnly && m.concealed ? () => setRevealing(m) : undefined}
          />
        ))}
      </ol>
      {moreError ? <p className="mt-3 text-sm text-blood">{moreError}</p> : null}
      {hasMore ? (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" onClick={loadMore} loading={loadingMore} loadingText={t("loadingMore")}>{t("loadMore")}</Button>
        </div>
      ) : null}
      <ConfirmDialog
        open={revealing !== null}
        tone="primary"
        title={t("revealTitle")}
        description={t("revealDescription")}
        confirmLabel={t("reveal")}
        loading={revealBusy}
        onCancel={() => setRevealing(null)}
        onConfirm={async () => {
          if (!revealing) return;
          setRevealBusy(true);
          try {
            await revealMovement(campaignId, revealing.id);
            toast.success(t("revealDone"));
            setRevealing(null);
            onChanged();
          } catch (err) {
            toast.error(getErrorMessage(err, t("revealError")));
          } finally {
            setRevealBusy(false);
          }
        }}
      />
      {correcting ? (
        <CorrectionDialog
          campaignId={campaignId}
          movement={correcting}
          onClose={() => setCorrecting(null)}
          onDone={onChanged}
        />
      ) : null}
    </>
  );
}

function MovementItem({ movement: m, onCorrect, onReveal }: { movement: Movement; onCorrect?: () => void; onReveal?: () => void }) {
  const t = useTranslations("treasury.history");
  const tType = useTranslations("treasury.types");
  const tCoins = useTranslations("treasury.coins");
  const locale = INTL_TAG[useLocale() as AppLocale];
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(m.createdAt));

  const refLabel = (r: WalletRef | null) => (r == null ? null : r.hidden ? t("hiddenWallet") : (r.label ?? "—"));
  const labelOf = (walletId: number) =>
    m.source?.walletId === walletId ? refLabel(m.source) : m.target?.walletId === walletId ? refLabel(m.target) : "—";
  const route = [refLabel(m.source), refLabel(m.target)].filter(Boolean).join(" → ");
  const actor = m.actorIsMe ? t("byYou") : m.actorUsername ? t("by", { name: m.actorUsername }) : t("byDeleted");
  const exchangeEntry = m.type === "EXCHANGE" ? m.entries[0] : undefined;

  return (
    <li>
      <article className="flex gap-3 rounded-[var(--radius-card)] border border-line bg-paper p-4">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-parchment text-ink-soft" aria-hidden="true">
          <Icon name={ICON[m.type]} size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="font-semibold text-ink">
              {tType(m.type)} <span className="font-normal text-ink-faint">#{m.id}</span>
            </p>
            <time className="text-sm text-ink-faint" dateTime={m.createdAt}>{date}</time>
          </div>
          {route ? <p className="text-sm text-ink-soft">{route}</p> : null}
          <p className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <CoinDisplay coins={m.requested} />
            {exchangeEntry ? (
              <>
                <span className="text-ink-faint" aria-hidden="true">→</span>
                <span className="sr-only">{t("exchangedFor")}</span>
                <CoinDisplay coins={received(exchangeEntry.delta)} emptyLabel={tCoins(`short.${m.exchangeTo ?? "PC"}`)} />
              </>
            ) : null}
          </p>
          {m.description ? <p className="mt-1 text-ink-soft italic">{m.description}</p> : null}
          {m.theft ? (
            <p className="mt-1 text-sm text-ink-soft">
              {m.theft.dc != null && m.theft.perception != null
                ? t("rollLine", { dc: m.theft.dc, perception: m.theft.perception, noticed: String(m.theft.noticed) })
                : t("noRoll")}
            </p>
          ) : null}
          {m.entries.length > 0 && m.type !== "EXCHANGE" ? (
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {m.entries.map((e) => (
                <li key={e.walletId} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-ink-soft">
                  <span className="font-medium">{labelOf(e.walletId)}:</span>
                  <CoinDisplay coins={e.delta} signed size="sm" />
                  <span className="text-ink-faint">{t("balanceAfter")}</span>
                  <CoinDisplay coins={e.balanceAfter} size="sm" emptyLabel={tCoins("empty")} />
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm text-ink-faint">{actor}</span>
            {m.correctedByMovementId ? <Badge tone="blood">{t("correctedBy", { id: m.correctedByMovementId })}</Badge> : null}
            {m.correctsMovementId ? <Badge tone="brass">{t("corrects", { id: m.correctsMovementId })}</Badge> : null}
            {m.concealed ? <Badge tone="blood">{t("concealed")}</Badge> : null}
            {m.revealedAt ? <Badge>{t("revealed")}</Badge> : null}
            {onReveal ? (
              <Button size="sm" variant="ghost" icon="eye" onClick={onReveal} className="ml-auto">{t("reveal")}</Button>
            ) : null}
            {onCorrect ? (
              <Button size="sm" variant="ghost" icon="undo" onClick={onCorrect} className={onReveal ? undefined : "ml-auto"}>{t("correct")}</Button>
            ) : null}
          </div>
        </div>
      </article>
    </li>
  );
}
