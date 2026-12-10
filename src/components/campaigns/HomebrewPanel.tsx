"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  addCampaignHomebrewFeat,
  addCampaignHomebrewRule,
  addCampaignHomebrewSpell,
  getCampaignHomebrew,
  removeCampaignHomebrewFeat,
  removeCampaignHomebrewRule,
  removeCampaignHomebrewSpell,
} from "@/api/campaignHomebrewApi";
import { listMyHomebrewFeats } from "@/api/featsApi";
import { listMyHomebrewSpells } from "@/api/spellsApi";
import { listMyRules } from "@/api/rulesApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { Button, EmptyState, ErrorState, IconButton, Modal, Skeleton, toast } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

type Kind = "rules" | "feats" | "spells";
type Item = { id: number; name: string };

/** Los textos de cada tipo están en campaignHomebrew.kinds.<kind>. */
const KINDS: Record<Kind, { href: (id: number) => string }> = {
  rules: { href: (id) => ROUTES.pf.rule(id) },
  feats: { href: (id) => ROUTES.pf.feat(id) },
  spells: { href: (id) => ROUTES.pf.spell(id) },
};

const actions = {
  rules: { add: addCampaignHomebrewRule, remove: removeCampaignHomebrewRule, mine: listMyRules },
  feats: { add: addCampaignHomebrewFeat, remove: removeCampaignHomebrewFeat, mine: listMyHomebrewFeats },
  spells: { add: addCampaignHomebrewSpell, remove: removeCampaignHomebrewSpell, mine: listMyHomebrewSpells },
};

const toItems = (list: Array<{ id?: number; name: string }> | undefined, locale: string): Item[] =>
  (list ?? []).filter((x): x is Item => typeof x.id === "number").sort((a, b) => a.name.localeCompare(b.name, locale));

function AddModal({ kind, enabledIds, campaignId, onClose, onChanged }: { kind: Kind | null; enabledIds: Set<number>; campaignId: number; onClose: () => void; onChanged: () => void }) {
  const t = useTranslations("campaignHomebrew");
  const locale = useLocale();
  const mine = useAsync(async () => (kind ? toItems(await actions[kind].mine(), locale) : []), [kind], { enabled: Boolean(kind) });
  const [busyId, setBusyId] = useState<number | null>(null);
  const available = (mine.data ?? []).filter((i) => !enabledIds.has(i.id));

  const add = async (item: Item) => {
    if (!kind) return;
    setBusyId(item.id);
    try {
      await actions[kind].add(campaignId, item.id);
      toast.success(t("enabled", { name: item.name }));
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open={Boolean(kind)} onClose={onClose} title={kind ? t(`kinds.${kind}.enableTitle`) : ""} description={t("enableDescription")}>
      {mine.loading ? (
        <Skeleton className="h-24" />
      ) : mine.error ? (
        <ErrorState message={mine.error} onRetry={mine.reload} />
      ) : available.length === 0 ? (
        <EmptyState
          icon="scroll"
          title={(mine.data ?? []).length === 0 ? t("noneCreated") : t("allEnabled")}
          action={<Link href={ROUTES.library.homebrew} className="font-semibold text-moss-700 hover:underline">{t("goToHomebrew")}</Link>}
        />
      ) : (
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {available.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="font-semibold">{item.name}</span>
              <Button size="sm" variant="subtle" icon="plus" loading={busyId === item.id} onClick={() => add(item)}>{t("enable")}</Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export function HomebrewPanel({ campaignId, isOwner }: { campaignId: number; isOwner: boolean }) {
  const t = useTranslations("campaignHomebrew");
  const locale = useLocale();
  const homebrew = useAsync(() => getCampaignHomebrew(campaignId), [campaignId]);
  const [adding, setAdding] = useState<Kind | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const groups = useMemo(
    () => ({
      rules: toItems(homebrew.data?.rules, locale),
      feats: toItems(homebrew.data?.feats, locale),
      spells: toItems(homebrew.data?.spells, locale),
    }),
    [homebrew.data, locale]
  );

  const remove = async (kind: Kind, item: Item) => {
    setBusy(`${kind}-${item.id}`);
    try {
      await actions[kind].remove(campaignId, item.id);
      toast.success(t("disabled", { name: item.name }));
      homebrew.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  if (homebrew.loading) return <div className="grid gap-4 md:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-40" />)}</div>;
  if (homebrew.error) return <ErrorState message={homebrew.error} onRetry={homebrew.reload} />;

  return (
    <div>
      <p className="mb-5 max-w-2xl text-ink-soft">
        {t("intro")} {isOwner ? t("ownerNote") : t("playerNote")}
      </p>
      <div className="grid gap-4 lg:grid-cols-3">
        {(Object.keys(KINDS) as Kind[]).map((kind) => (
          <section key={kind} className="flex flex-col rounded-[var(--radius-card)] border border-line bg-paper">
            <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h2 className="text-lg font-semibold">
                {t(`kinds.${kind}.title`)} <span className="tabular text-base font-normal text-ink-faint">{groups[kind].length}</span>
              </h2>
              {isOwner ? <IconButton icon="plus" size="sm" label={t(`kinds.${kind}.enableOne`)} onClick={() => setAdding(kind)} /> : null}
            </header>
            {groups[kind].length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-ink-faint">{t("noneEnabled")}</p>
            ) : (
              <ul className="divide-y divide-line">
                {groups[kind].map((item) => (
                  <li key={item.id} className="flex items-center gap-2 px-4 py-2">
                    <Link href={KINDS[kind].href(item.id)} className="min-w-0 flex-1 truncate font-semibold hover:text-moss-700">{item.name}</Link>
                    {isOwner ? (
                      <IconButton icon="x" size="sm" label={t("remove", { name: item.name })} disabled={busy === `${kind}-${item.id}`} onClick={() => remove(kind, item)} />
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {isOwner ? (
        <AddModal
          kind={adding}
          campaignId={campaignId}
          enabledIds={new Set(adding ? groups[adding].map((i) => i.id) : [])}
          onClose={() => setAdding(null)}
          onChanged={homebrew.reload}
        />
      ) : null}
    </div>
  );
}
