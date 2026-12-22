"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  addRule,
  changeRule,
  deleteRuleset,
  getRuleset,
  resetRuleset,
  revertRule,
  updateRuleset,
} from "@/api/craftingRulesetsApi";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  ErrorState,
  Field,
  Input,
  LoadingState,
  SearchInput,
  Select,
  TabPanel,
  Tabs,
  Textarea,
  toast,
} from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { RulesetApiProvider } from "@/lib/crafting/rulesetApi";
import { getErrorMessage } from "@/lib/errors";
import type { RulesetDetail } from "@/types/craftingRulesets";
import type { CraftCategory } from "../CategoryStep";
import { CurseWizard } from "../CurseWizard";
import { MagicWizard } from "../MagicWizard";
import { MundaneWizard } from "../MundaneWizard";
import { PoisonWizard } from "../PoisonWizard";
import { AddRuleDialog, type NewRule } from "./AddRuleDialog";
import { RuleCard, type RuleAction } from "./RuleCard";
import { SharePanel } from "./SharePanel";

// Ids propios: la herramienta de afuera ya tiene pestañas «calc» y «rules» (los id del DOM no se pueden repetir).
type Tab = "rs-calc" | "rs-rules" | "rs-share";
const CATEGORIES = ["ALL", "GENERAL", "MUNDANE", "MAGIC", "MATERIAL", "POISON", "CURSED"] as const;

/** Las reglas que el conjunto quita, siempre a la vista (pedido del usuario: tiene que estar marcado constantemente). */
export function DisabledBanner({ detail }: { detail: RulesetDetail }) {
  const t = useTranslations("crafting.custom");
  if (!detail.disabled.length) return null;
  const names = detail.disabled.map((code) => {
    const r = detail.rules.find((x) => x.code === code);
    return r ? `${r.name} (${code})` : code;
  });
  return (
    <Alert tone="warning" title={t("disabledTitle", { n: names.length })}>
      <ul className="mt-1 list-disc pl-5">
        {names.map((n) => <li key={n}>{n}</li>)}
      </ul>
      <p className="mt-1">{t("disabledHint")}</p>
    </Alert>
  );
}

/**
 * Un conjunto de reglas del fabricador personalizado. El dueño cambia, quita y agrega reglas, vuelve a las oficiales
 * y lo manda a jugadores; quien lo recibió lo usa para calcular. Las reglas oficiales no cambian nunca.
 */
export function RulesetView({ id, onBack, onChanged }: { id: number; onBack: () => void; onChanged: () => void }) {
  const t = useTranslations("crafting.custom");
  const tc = useTranslations("crafting.custom.categories");
  const detail = useAsync(() => getRuleset(id), [id]);
  const [tab, setTab] = useState<Tab>("rs-calc");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState<"MATERIAL" | "NOTE" | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "reset" | null>(null);
  const [editingMeta, setEditingMeta] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("ALL");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [craftCategory, setCraftCategory] = useState<CraftCategory>("mundane");

  const d = detail.data;
  const rules = useMemo(() => {
    if (!d) return [];
    const q = query.trim().toLowerCase();
    return d.rules.filter((r) => (category === "ALL" || r.category === category)
      && (!onlyChanged || r.state !== "OFFICIAL")
      && (!q || r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q) || (r.summary ?? "").toLowerCase().includes(q)));
  }, [d, query, category, onlyChanged]);

  if (detail.loading && !d) return <LoadingState />;
  if (detail.error || !d) return <ErrorState message={detail.error ?? ""} onRetry={detail.reload} />;
  const s = d.ruleset;

  const run = async (fn: () => Promise<RulesetDetail>, done?: string) => {
    setBusy(true);
    try {
      detail.setData(await fn());
      onChanged();
      if (done) toast.success(done);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      detail.reload();
      return false;
    } finally {
      setBusy(false);
    }
  };

  const onAction = (a: RuleAction) => {
    const v = s.version;
    switch (a.type) {
      case "replace":
        return run(() => changeRule(id, a.code, { action: "REPLACE", params: a.params, note: a.note, version: v }), t("rule.saved"));
      case "disable":
        return run(() => changeRule(id, a.code, { action: "DISABLE", note: a.note, version: v }), t("rule.disabled"));
      case "revert":
        return run(() => revertRule(id, a.code, v), t("rule.reverted"));
      case "editAdded":
        return run(() => changeRule(id, a.code, { params: a.params, name: a.name, summary: a.summary, version: v }), t("rule.saved"));
    }
  };

  const add = async (r: NewRule) => {
    setBusy(true);
    setAddError(null);
    try {
      detail.setData(await addRule(id, { ...r, version: s.version }));
      onChanged();
      setAdding(null);
      toast.success(t("add.added"));
    } catch (err) {
      setAddError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const saveMeta = async () => {
    setBusy(true);
    try {
      await updateRuleset(id, { name: name.trim(), note: note.trim() || null, version: s.version });
      setEditingMeta(false);
      detail.reload();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteRuleset(id, s.version);
      toast.success(t("deleted"));
      onChanged();
      onBack();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const items: { id: Tab; label: string }[] = [
    { id: "rs-calc", label: t("tabs.calc") },
    { id: "rs-rules", label: t("tabs.rules") },
  ];
  if (d.canEdit) items.push({ id: "rs-share", label: t("tabs.share") });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="ghost" size="sm" icon="arrowLeft" onClick={onBack}>{t("back")}</Button>
      </div>

      <header className="flex flex-col gap-2">
        {editingMeta ? (
          <div className="flex flex-col gap-3">
            <Field label={t("name")} required>
              {(f) => <Input id={f.id} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            <Field label={t("note")}>
              {(f) => <Textarea id={f.id} rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />}
            </Field>
            <div className="flex gap-2">
              <Button size="sm" icon="check" loading={busy} disabled={!name.trim()} onClick={saveMeta}>{t("save")}</Button>
              <Button size="sm" variant="secondary" onClick={() => setEditingMeta(false)}>{t("cancel")}</Button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="font-display text-2xl font-semibold">{s.name}</h2>
            {s.note ? <p className="text-ink-soft">{s.note}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Badge tone="brass">{t("counts.replaced", { n: s.replaced })}</Badge>
              <Badge tone="blood">{t("counts.disabled", { n: s.disabled })}</Badge>
              <Badge tone="moss">{t("counts.added", { n: s.added })}</Badge>
            </div>
            {d.canEdit ? (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon="edit" onClick={() => { setName(s.name); setNote(s.note ?? ""); setEditingMeta(true); }}>
                  {t("editMeta")}
                </Button>
                <Button size="sm" variant="secondary" icon="undo" disabled={busy || (!s.replaced && !s.disabled && !s.added)} onClick={() => setConfirm("reset")}>
                  {t("reset")}
                </Button>
                <Button size="sm" variant="ghost" icon="trash" onClick={() => setConfirm("delete")}>{t("delete")}</Button>
              </div>
            ) : null}
          </>
        )}
      </header>

      <Alert tone="info">{t("notOfficial")}</Alert>
      {!d.canEdit ? (
        <Alert tone="info">
          {t("readOnly", { owner: s.ownerName, campaigns: s.sharedIn.map((c) => c.campaignName).join(", ") })}
        </Alert>
      ) : null}
      <DisabledBanner detail={d} />

      <Tabs label={t("tabsLabel")} value={tab} onChange={setTab} items={items} />
      <TabPanel id="rs-calc" active={tab === "rs-calc"}>
        <RulesetApiProvider rulesetId={id}>
          {/* La clave rehace el asistente cuando cambian las reglas: las opciones y la vista previa salen de ellas. */}
          <div key={`${craftCategory}-${s.version}`}>
            {craftCategory === "magic" || craftCategory === "repair" ? (
              <MagicWizard repair={craftCategory === "repair"} onCategory={setCraftCategory} />
            ) : craftCategory === "poison" ? (
              <PoisonWizard onCategory={setCraftCategory} />
            ) : craftCategory === "cursed" ? (
              <CurseWizard onCategory={setCraftCategory} />
            ) : (
              <MundaneWizard material={craftCategory === "material"} onCategory={setCraftCategory} />
            )}
          </div>
        </RulesetApiProvider>
      </TabPanel>
      <TabPanel id="rs-rules" active={tab === "rs-rules"}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label={t("search")} className="min-w-56 flex-1">
              {(f) => <SearchInput id={f.id} value={query} onChange={(e) => setQuery(e.target.value)} />}
            </Field>
            <Field label={t("category")}>
              {(f) => (
                <Select id={f.id} value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c === "ALL" ? t("allCategories") : tc(c)}</option>)}
                </Select>
              )}
            </Field>
            <Checkbox label={t("onlyChanged")} checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} />
          </div>
          {d.canEdit ? (
            <div className="flex flex-wrap gap-2">
              {d.addableKinds.includes("MATERIAL") ? (
                <Button size="sm" icon="plus" onClick={() => { setAddError(null); setAdding("MATERIAL"); }}>{t("addMaterial")}</Button>
              ) : null}
              {d.addableKinds.includes("NOTE") ? (
                <Button size="sm" variant="secondary" icon="plus" onClick={() => { setAddError(null); setAdding("NOTE"); }}>{t("addNote")}</Button>
              ) : null}
            </div>
          ) : null}
          <p className="text-sm text-ink-faint" aria-live="polite">{t("shown", { n: rules.length, total: d.rules.length })}</p>
          <div className="flex flex-col gap-3">
            {rules.map((r) => (
              <RuleCard key={`${r.code}-${s.version}`} rule={r} canEdit={d.canEdit} busy={busy} onAction={onAction} />
            ))}
          </div>
        </div>
      </TabPanel>
      {d.canEdit ? (
        <TabPanel id="rs-share" active={tab === "rs-share"}>
          <SharePanel rulesetId={id} />
        </TabPanel>
      ) : null}

      {adding ? (
        <AddRuleDialog
          kind={adding}
          open
          rules={d.rules}
          busy={busy}
          error={addError}
          onClose={() => setAdding(null)}
          onAdd={add}
        />
      ) : null}
      <ConfirmDialog
        open={confirm === "reset"}
        title={t("resetTitle")}
        description={t("resetHint")}
        confirmLabel={t("reset")}
        loading={busy}
        onConfirm={async () => { await run(() => resetRuleset(id, s.version), t("resetDone")); setConfirm(null); }}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        title={t("deleteTitle", { name: s.name })}
        description={t("deleteHint")}
        confirmLabel={t("delete")}
        loading={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
