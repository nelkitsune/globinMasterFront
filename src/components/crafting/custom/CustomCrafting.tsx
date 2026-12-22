"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createRuleset, listRulesets } from "@/api/craftingRulesetsApi";
import { Alert, Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import type { RulesetSummary } from "@/types/craftingRulesets";
import { RulesetView } from "./RulesetView";

/**
 * Fabricador personalizado (D-44): un apartado aparte de la herramienta oficial. El director arma conjuntos de
 * reglas propios sobre las del libro (cambia valores y tablas, quita o agrega reglas) y los manda a jugadores de sus
 * campañas, que los usan sin poder cambiarlos. La herramienta oficial no cambia.
 */
export function CustomCrafting() {
  const t = useTranslations("crafting.custom");
  const list = useAsync(listRulesets, []);
  const [open, setOpen] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  if (open !== null) {
    return <RulesetView key={open} id={open} onBack={() => setOpen(null)} onChanged={list.reload} />;
  }

  const create = async () => {
    setCreating(true);
    try {
      const s = await createRuleset({ name: name.trim() });
      setName("");
      list.reload();
      setOpen(s.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const all = list.data ?? [];
  const mine = all.filter((r) => r.mine);
  const shared = all.filter((r) => !r.mine);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-semibold">{t("title")}</h2>
        <p className="text-ink-soft">{t("intro")}</p>
      </div>
      <Alert tone="info">{t("officialUntouched")}</Alert>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void create();
        }}
      >
        <Field label={t("newName")} hint={t("newNameHint")} className="min-w-64 flex-1">
          {(f) => <Input id={f.id} aria-describedby={f.describedBy} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Button type="submit" icon="plus" loading={creating} disabled={!name.trim()}>{t("create")}</Button>
      </form>

      {list.loading && !list.data ? <LoadingState /> : list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : (
        <>
          <section aria-labelledby="custom-mine" className="flex flex-col gap-3">
            <h3 id="custom-mine" className="font-display text-lg font-semibold">{t("mine")}</h3>
            {mine.length ? mine.map((r) => <RulesetCard key={r.id} r={r} onOpen={setOpen} />) : (
              <EmptyState icon="hammer" headingLevel={3} title={t("emptyMine")} description={t("emptyMineHint")} />
            )}
          </section>
          {shared.length ? (
            <section aria-labelledby="custom-shared" className="flex flex-col gap-3">
              <h3 id="custom-shared" className="font-display text-lg font-semibold">{t("shared")}</h3>
              {shared.map((r) => <RulesetCard key={r.id} r={r} onOpen={setOpen} />)}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function RulesetCard({ r, onOpen }: { r: RulesetSummary; onOpen: (id: number) => void }) {
  const t = useTranslations("crafting.custom");
  return (
    <article className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-line bg-paper p-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h4 className="font-semibold">{r.name}</h4>
        {!r.mine ? (
          <p className="text-sm text-ink-soft">
            {t("sharedBy", { owner: r.ownerName, campaigns: r.sharedIn.map((c) => c.campaignName).join(", ") })}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Badge tone="brass">{t("counts.replaced", { n: r.replaced })}</Badge>
          <Badge tone="blood">{t("counts.disabled", { n: r.disabled })}</Badge>
          <Badge tone="moss">{t("counts.added", { n: r.added })}</Badge>
        </div>
      </div>
      <Button size="sm" variant="secondary" onClick={() => onOpen(r.id)}>
        {t("open")}<span className="sr-only"> {r.name}</span>
      </Button>
    </article>
  );
}
