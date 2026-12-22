"use client";

import { useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  checkProject,
  getProject,
  payProject,
  projectStep,
  startProject,
  workOnProject,
  type SimpleStep,
} from "@/api/craftingCampaignApi";
import { newIdempotencyKey } from "@/api/treasuryApi";
import { Alert, Badge, Button, Checkbox, ErrorState, Field, Input, Skeleton, Textarea, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { hoursOf, progressPercent, statusTone } from "@/lib/crafting/campaign";
import { getErrorMessage } from "@/lib/errors";
import type { CraftingSettings, ProjectDetail, ProjectEvent } from "@/types/craftingCampaign";
import { CraftResult } from "../CraftResult";
import { MagicResult } from "../MagicResult";
import { ConstructionView } from "./ConstructionView";

/** Una clave por operación: el reintento de la misma operación la reusa, una nueva la cambia. */
function useOperationKey() {
  const ref = useRef<string>(newIdempotencyKey());
  return { current: () => ref.current, renew: () => (ref.current = newIdempotencyKey()) };
}

function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-2 flex-1 overflow-hidden rounded-full bg-parchment">
        <div className="h-full bg-moss-500" style={{ width: `${value}%` }} />
      </div>
      <span className="tabular w-12 text-right text-sm">{value} %</span>
    </div>
  );
}

function EventLine({ e }: { e: ProjectEvent }) {
  const t = useTranslations("crafting.campaign.events");
  const format = useFormatter();
  const d = (e.data ?? {}) as Record<string, string | number | boolean>;
  let detail: string | null = null;
  if (e.type === "CHECK") {
    detail = t("checkDetail", {
      roller: String(d.roller ?? ""),
      d20: d.d20 === undefined ? "—" : String(d.d20),
      total: String(d.total ?? ""),
      dc: String(d.dc ?? ""),
      outcome: String(d.outcome ?? ""),
    });
    if (d.exposed) detail += " " + t("exposed");
  } else if (e.type === "WORK") {
    detail = t("workDetail", { hours: Number(d.hours ?? 0) });
  } else if ((e.type === "STARTED" || e.type === "PAYMENT") && d.paid === false) {
    detail = t("notCharged");
  } else if (d.note) {
    detail = String(d.note);
  }
  return (
    <li className="flex flex-col gap-0.5 border-l-2 border-line pl-3">
      <span className="text-sm">
        <strong>{t(`type.${e.type}`)}</strong> <span className="text-ink-faint">· {e.actor} · {format.dateTime(new Date(e.createdAt), { dateStyle: "short", timeStyle: "short" })}</span>
      </span>
      {detail ? <span className="text-sm text-ink-soft">{detail}</span> : null}
    </li>
  );
}

/** Detalle de una fabricación: avance, acciones que el servidor permite, resultado y su historial. */
export function ProjectDetailView({ campaignId, projectId, settings, onChanged, onBack }: {
  campaignId: number;
  projectId: number;
  settings: CraftingSettings;
  onChanged: () => void;
  onBack: () => void;
}) {
  const t = useTranslations("crafting.campaign.detail");
  const ts = useTranslations("crafting.campaign.status");
  const detail = useAsync(() => getProject(campaignId, projectId), [campaignId, projectId]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [pay, setPay] = useState(true);
  const [hours, setHours] = useState("8");
  const [d20, setD20] = useState("");
  const startKey = useOperationKey();
  const checkKey = useOperationKey();
  const payKey = useOperationKey();

  if (detail.loading) return <Skeleton className="h-64" />;
  if (detail.error || !detail.data) return <ErrorState message={detail.error ?? ""} onRetry={detail.reload} />;
  const d = detail.data;
  const p = d.project;
  const a = d.actions;

  const run = async (op: () => Promise<ProjectDetail>, ok: string, key?: { renew: () => void }) => {
    setBusy(true);
    try {
      detail.setData(await op());
      key?.renew();
      toast.success(ok);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const step = (s: SimpleStep) => run(() => projectStep(campaignId, p.id, s, p.version, note.trim() || undefined), t(`done.${s}`));
  const manual = settings.rollMode !== "SERVER";
  const server = settings.rollMode !== "MANUAL";
  const d20Value = Number(d20);
  const d20Valid = Number.isInteger(d20Value) && d20Value >= 1 && d20Value <= 20;
  const hoursValue = Number(hours);
  const hoursValid = Number.isInteger(hoursValue) && hoursValue >= 1 && hoursValue <= 8;
  const time = hoursOf(p);
  const result = d.result;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Button variant="ghost" size="sm" icon="arrowLeft" onClick={onBack}>{t("back")}</Button>
      </div>
      <header className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-xl font-semibold">{p.name}</h3>
        <Badge tone={statusTone(p.status)}>{ts(p.status)}</Badge>
        <span className="text-sm text-ink-faint">{t("by", { character: p.characterName, user: p.createdBy })}</span>
      </header>
      {d.ruleset ? (
        <Alert tone="warning" title={t("ruleset.title", { name: d.ruleset.name })}>
          <p>{t(d.ruleset.fixed ? "ruleset.fixed" : "ruleset.live")}</p>
          {d.ruleset.disabled.length ? <p>{t("ruleset.disabled", { codes: d.ruleset.disabled.join(", ") })}</p> : null}
          {d.ruleset.replaced.length ? <p>{t("ruleset.replaced", { codes: d.ruleset.replaced.join(", ") })}</p> : null}
          {d.ruleset.added.length ? <p>{t("ruleset.added", { codes: d.ruleset.added.join(", ") })}</p> : null}
        </Alert>
      ) : null}

      {p.status === "IN_PROGRESS" || p.targetUnits > 0 ? (
        <section aria-label={t("progress")} className="flex flex-col gap-2">
          {d.components.length > 1
            ? d.components.map((c) => <div key={c.key}><p className="text-sm">{c.label}</p><Progress value={progressPercent(c)} label={c.label} /></div>)
            : <Progress value={progressPercent(p)} label={t("progress")} />}
          {time ? <p className="text-sm text-ink-soft">{t("hours", { done: time.done, total: time.total })}</p> : null}
          <p className="text-sm text-ink-soft">
            {t("paid", { paid: p.paid.text })}
            {p.owed.num > 0 ? <> · <strong className="text-blood">{t("owed", { owed: p.owed.text })}</strong></> : null}
          </p>
        </section>
      ) : null}

      {a.approve || a.reject || a.cancel ? (
        <Field label={t("note")} hint={t("noteHint")}>
          {(f) => <Textarea id={f.id} aria-describedby={f.describedBy} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        {a.submit ? <Button onClick={() => step("submit")} loading={busy} icon="flag">{t("submit")}</Button> : null}
        {a.approve ? <Button onClick={() => step("approve")} loading={busy} icon="check">{t("approve")}</Button> : null}
        {a.reject ? <Button variant="danger" onClick={() => step("reject")} disabled={busy} icon="x">{t("reject")}</Button> : null}
        {a.start ? (
          <>
            {settings.dm ? <Checkbox label={t("charge")} checked={pay} onChange={(e) => setPay(e.target.checked)} /> : null}
            <Button onClick={() => run(() => startProject(campaignId, p.id, p.version, startKey.current(), pay), t("done.start"), startKey)} loading={busy} icon="play">
              {t("start", { charge: result?.charge.text ?? "" })}
            </Button>
          </>
        ) : null}
        {a.work ? (
          <>
            <Field label={t("workHours")} error={hours && !hoursValid ? t("hoursRange") : undefined}>
              {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} className="w-24" inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value)} />}
            </Field>
            <Button onClick={() => run(() => workOnProject(campaignId, p.id, p.version, hoursValue), t("done.work"))} disabled={!hoursValid || busy} icon="hammer">{t("work")}</Button>
          </>
        ) : null}
        {a.check ? (
          <>
            {manual ? (
              <>
                <Field label={t("d20")} error={d20 && !d20Valid ? t("d20Range") : undefined}>
                  {(f) => <Input id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} className="w-24" inputMode="numeric" value={d20} onChange={(e) => setD20(e.target.value)} />}
                </Field>
                <Button onClick={() => run(() => checkProject(campaignId, p.id, { version: p.version, d20: d20Value }, checkKey.current()), t("done.check"), checkKey)} disabled={!d20Valid || busy} icon="check">{t("checkManual")}</Button>
              </>
            ) : null}
            {server ? (
              <Button variant="secondary" onClick={() => run(() => checkProject(campaignId, p.id, { version: p.version }, checkKey.current()), t("done.check"), checkKey)} disabled={busy} icon="dice">{t("checkServer")}</Button>
            ) : null}
            {settings.allowTake10 ? (
              <Button variant="secondary" onClick={() => run(() => checkProject(campaignId, p.id, { version: p.version, takeTen: true }, checkKey.current()), t("done.check"), checkKey)} disabled={busy}>{t("takeTen")}</Button>
            ) : null}
          </>
        ) : null}
        {a.pay ? (
          <Button variant="secondary" onClick={() => run(() => payProject(campaignId, p.id, p.version, payKey.current(), pay), t("done.pay"), payKey)} disabled={busy} icon="coins">
            {t("pay", { owed: p.owed.text })}
          </Button>
        ) : null}
        {a.cancel ? <Button variant="ghost" onClick={() => step("cancel")} disabled={busy}>{t("cancel")}</Button> : null}
      </div>
      {p.status === "PENDING_APPROVAL" && !settings.dm ? <Alert tone="info">{t("waiting")}</Alert> : null}
      {p.status === "CURSED" ? <Alert tone="warning">{t("cursed")}</Alert> : null}

      {d.construction ? <ConstructionView construction={d.construction} compared /> : null}
      {result?.mundane ? <CraftResult result={result.mundane} /> : null}
      {result?.magic ? <MagicResult result={result.magic} /> : null}

      <section aria-labelledby={`events-${p.id}`}>
        <h4 id={`events-${p.id}`} className="mb-2 font-display font-semibold">{t("history")}</h4>
        <ol className="flex flex-col gap-2">
          {[...d.events].reverse().map((e) => <EventLine key={e.id} e={e} />)}
        </ol>
      </section>
    </div>
  );
}
