"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getCampaignById } from "@/api/campaignsApi";
import { listCampaignCharacters } from "@/api/campaignCharacterApi";
import { clearPersonalRolls, listCampaignRolls, listPersonalRolls, rollGeneral, rollGroup, rollInCampaign } from "@/api/diceApi";
import { useAsync } from "@/hooks/useAsync";
import { announceRoll, onRollMessage } from "@/lib/dice/channel";
import { clearLocalRolls, pushLocalRoll } from "@/lib/dice/localHistory";
import { getErrorMessage } from "@/lib/errors";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/cn";
import { useAuthStore } from "@/store/useAuthStore";
import type { CampaignRollFilter, DiceRoll } from "@/types/dice";
import { Alert, Button, ConfirmDialog, Field, LoadingState, Select, Tabs, TabPanel, toast } from "@/components/ui";
import { GroupRollForm } from "./GroupRollForm";
import { RollForm, type RollCharacterOption } from "./RollForm";
import { RollHistory } from "./RollHistory";
import { useRollHistory } from "./useRollHistory";

const POLL_MS = 10_000;

function Layout({ embedded, form, history }: { embedded: boolean; form: React.ReactNode; history: React.ReactNode }) {
  return (
    <div className={cn("grid gap-6", !embedded && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start")}>
      <div className="min-w-0">{form}</div>
      {history}
    </div>
  );
}

/** Sin campaña: el backend calcula; con sesión se guarda en la cuenta, sin sesión queda en la pestaña. */
function GeneralDice({ embedded }: { embedded: boolean }) {
  const t = useTranslations("dice");
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuth = useAuthStore((s) => s.hydrated && s.isAuthenticated);
  const scope = isAuth ? "personal" : "local";
  const loader = useCallback((before: number | null) => listPersonalRolls(before), []);
  const history = useRollHistory({ scope, loader: isAuth ? loader : null, enabled: hydrated, deps: [scope] });
  const [confirm, setConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  // Otra ventana de esta sesión del navegador tiró sin sesión: se guarda también en esta pestaña.
  useEffect(() => {
    if (isAuth) return;
    return onRollMessage((msg) => {
      if (msg.scope !== "local") return;
      if (msg.type === "cleared") clearLocalRolls();
      else pushLocalRoll(msg.roll);
    });
  }, [isAuth]);

  const roll = async (body: Parameters<typeof rollGeneral>[0]) => {
    let res: DiceRoll = await rollGeneral(body);
    if (!isAuth) res = pushLocalRoll(res)[0];
    history.add(res);
    announceRoll({ type: "rolled", scope, roll: res });
  };

  const clear = async () => {
    setClearing(true);
    try {
      if (isAuth) await clearPersonalRolls();
      else clearLocalRolls();
      history.clear();
      announceRoll({ type: "cleared", scope });
      setConfirm(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setClearing(false);
    }
  };

  if (!hydrated) return <LoadingState />;
  return (
    <>
      <Layout
        embedded={embedded}
        form={<RollForm onRoll={roll} />}
        history={
          <RollHistory
            {...history}
            onLoadMore={() => void history.loadMore()}
            onRetry={() => void history.reload()}
            note={<p className="text-sm text-ink-faint">{isAuth ? t("personalNote") : t("localNote")}</p>}
            toolbar={
              history.items.length > 0 ? (
                <Button size="sm" variant="ghost" icon="trash" onClick={() => setConfirm(true)}>{t("clear")}</Button>
              ) : null
            }
          />
        }
      />
      <ConfirmDialog
        open={confirm}
        title={t("clearTitle")}
        description={isAuth ? t("clearDescription") : t("clearLocalDescription")}
        confirmLabel={t("clear")}
        tone="danger"
        loading={clearing}
        onCancel={() => setConfirm(false)}
        onConfirm={clear}
      />
    </>
  );
}

const FILTERS_DM: CampaignRollFilter[] = ["all", "public", "secret", "mine"];
const FILTERS_PLAYER: CampaignRollFilter[] = ["all", "mine"];

/** En una campaña: los jugadores tiran públicas; el director, públicas, secretas y grupales. */
function CampaignDice({ campaignId, embedded }: { campaignId: number; embedded: boolean }) {
  const t = useTranslations("dice");
  const ti = useTranslations("initiative");
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id);
  const enabled = hydrated && isAuthenticated;
  const campaign = useAsync(() => getCampaignById(campaignId), [campaignId], { enabled });
  const chars = useAsync(() => listCampaignCharacters(campaignId), [campaignId], { enabled: enabled && !!campaign.data });
  const isDm = !!campaign.data && campaign.data.ownerId === userId;
  const readOnly = !!campaign.data && !campaign.data.active;
  const [filter, setFilter] = useState<CampaignRollFilter>("all");
  const [mode, setMode] = useState<"single" | "group">("single");

  const loader = useCallback((before: number | null) => listCampaignRolls(campaignId, filter, before), [campaignId, filter]);
  const accept = useCallback(
    (r: DiceRoll) =>
      r.campaignId === campaignId &&
      (filter === "all" || (filter === "public" && r.visibility === "PUBLIC") || (filter === "secret" && r.visibility === "SECRET") ||
        (filter === "mine" && r.authorId === userId)),
    [campaignId, filter, userId]
  );
  const history = useRollHistory({ scope: campaignId, loader, accept, pollMs: POLL_MS, enabled: enabled && !!campaign.data, deps: [campaignId, filter] });

  if (hydrated && !isAuthenticated) {
    const next = `${pathname}${search ? `?${search}` : ""}`;
    return (
      <Alert tone="info">
        <p>{t("loginRequired")}</p>
        <Link href={`${ROUTES.login}?next=${encodeURIComponent(next)}`} className="mt-2 inline-block font-semibold text-moss-700 underline">
          {ti("login")}
        </Link>
      </Alert>
    );
  }
  if (!enabled || campaign.loading) return <LoadingState />;
  if (campaign.error || !campaign.data) return <Alert tone="error">{campaign.error ?? t("campaignError")}</Alert>;

  const all = (chars.data ?? []).filter((c) => !c.isDeleted);
  const options: RollCharacterOption[] = (isDm ? all : all.filter((c) => c.userId === userId)).map((c) => ({ id: c.characterId, name: c.characterName }));

  const publish = (res: DiceRoll) => {
    history.add(res);
    announceRoll({ type: "rolled", scope: campaignId, roll: res });
    if (res.visibility === "SECRET") toast.success(t("secretDone"));
  };

  const single = <RollForm campaign={{ characters: options, isDm }} disabled={readOnly} onRoll={async (b) => publish(await rollInCampaign(campaignId, b))} />;
  const form = (
    <>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-display text-lg font-bold">{t("campaignRolls", { name: campaign.data.name })}</p>
        <Link href={ROUTES.campaign(campaignId)} className="text-sm font-semibold text-moss-700 hover:underline">{ti("goToCampaign")}</Link>
      </div>
      {readOnly ? <Alert tone="info" className="mb-4">{t("archivedReadOnly")}</Alert> : null}
      {isDm ? (
        <>
          <Tabs
            label={t("modeLabel")}
            value={mode}
            onChange={setMode}
            items={[{ id: "single", label: t("modeSingle") }, { id: "group", label: t("modeGroup") }]}
          />
          <TabPanel id="single" active={mode === "single"}>{single}</TabPanel>
          <TabPanel id="group" active={mode === "group"}>
            <GroupRollForm characters={options} disabled={readOnly} onRoll={async (b) => publish(await rollGroup(campaignId, b))} />
          </TabPanel>
        </>
      ) : (
        single
      )}
    </>
  );

  return (
    <Layout
      embedded={embedded}
      form={form}
      history={
        <RollHistory
          {...history}
          onLoadMore={() => void history.loadMore()}
          onRetry={() => void history.reload()}
          note={<p className="text-sm text-ink-faint">{isDm ? t("dmNote") : t("playerNote")}</p>}
          toolbar={
            <Field label={t("filterLabel")} className="flex-row items-center gap-2">
              {(p) => (
                <div className="w-36">
                  <Select id={p.id} value={filter} onChange={(e) => setFilter(e.target.value as CampaignRollFilter)}>
                    {(isDm ? FILTERS_DM : FILTERS_PLAYER).map((f) => <option key={f} value={f}>{t(`filters.${f}`)}</option>)}
                  </Select>
                </div>
              )}
            </Field>
          }
        />
      }
    />
  );
}

/** Gestor de tiradas: en la página, en una ventana flotante o en una independiente. */
export function DiceTool({ campaignId, embedded = false }: { campaignId: number | null; embedded?: boolean }) {
  return campaignId ? <CampaignDice campaignId={campaignId} embedded={embedded} /> : <GeneralDice embedded={embedded} />;
}
