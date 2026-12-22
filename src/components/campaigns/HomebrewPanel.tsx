"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  addCampaignHomebrewFeat,
  addCampaignHomebrewItem,
  addCampaignHomebrewRule,
  addCampaignHomebrewSpell,
  getCampaignHomebrew,
  removeCampaignHomebrewFeat,
  removeCampaignHomebrewItem,
  removeCampaignHomebrewRule,
  removeCampaignHomebrewSpell,
} from "@/api/campaignHomebrewApi";
import { listMyHomebrewFeats } from "@/api/featsApi";
import { listMyHomebrewSpells } from "@/api/spellsApi";
import { listMyRules } from "@/api/rulesApi";
import { listMyItems } from "@/api/itemsApi";
import type { CodexItem } from "@/types/codex";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { Button, EmptyState, ErrorState, IconButton, Modal, Skeleton, toast } from "@/components/ui";
import { ROUTES } from "@/lib/routes";
import { DEFAULT_EDITION, editionByCode } from "@/lib/codex/editions";
import type { EditionCode } from "@/types/content";

type Kind = "rules" | "feats" | "spells" | "items";
type Item = { id: number; name: string; edition?: EditionCode };

/** Los textos de cada tipo están en campaignHomebrew.kinds.<kind>. El orden es el de las columnas. */
const KINDS: Kind[] = ["rules", "feats", "spells", "items"];

/**
 * Ficha del contenido: en el Codex de la edición de la campaña, salvo los objetos, que tienen su propia ficha
 * de contenido casero (el Codex solo muestra los oficiales).
 */
const itemHref = (kind: Kind, id: number, edition?: EditionCode) =>
  kind === "items" ? ROUTES.library.homebrewItem(id) : ROUTES.codex.item((editionByCode(edition) ?? DEFAULT_EDITION).slug, kind, id);

/** Objetos (tarjetas del Codex) como elementos de la lista. */
const fromCards = (cards: CodexItem[] | undefined) => (cards ?? []).map((c) => ({ id: c.head.id, name: c.head.name, edition: c.head.edition }));

const actions = {
  rules: { add: addCampaignHomebrewRule, remove: removeCampaignHomebrewRule, mine: listMyRules },
  feats: { add: addCampaignHomebrewFeat, remove: removeCampaignHomebrewFeat, mine: listMyHomebrewFeats },
  spells: { add: addCampaignHomebrewSpell, remove: removeCampaignHomebrewSpell, mine: listMyHomebrewSpells },
  items: { add: addCampaignHomebrewItem, remove: removeCampaignHomebrewItem, mine: async () => fromCards(await listMyItems()) },
};

const toItems = (list: Array<{ id?: number; name: string; edition?: EditionCode }> | undefined, locale: string): Item[] =>
  (list ?? []).filter((x): x is Item => typeof x.id === "number").sort((a, b) => a.name.localeCompare(b.name, locale));

/**
 * Elegir contenido casero propio para habilitar. Solo se ofrece el de la edición de la campaña: el
 * backend rechaza (409) el de otra edición, y mostrarlo solo llevaría a ese error.
 */
function AddModal({
  kind,
  enabledIds,
  campaignId,
  edition,
  onClose,
  onChanged,
}: {
  kind: Kind | null;
  enabledIds: Set<number>;
  campaignId: number;
  edition: EditionCode;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useTranslations("campaignHomebrew");
  const locale = useLocale();
  const mine = useAsync(async () => (kind ? toItems(await actions[kind].mine(), locale) : []), [kind], { enabled: Boolean(kind) });
  const [busyId, setBusyId] = useState<number | null>(null);
  // Sin edición en la respuesta (contenido de antes del multisistema) se asume PF1E, como en el backend.
  const ofEdition = (mine.data ?? []).filter((i) => (i.edition ?? "PF1E") === edition);
  const available = ofEdition.filter((i) => !enabledIds.has(i.id));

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
          title={ofEdition.length === 0 ? t("noneCreated") : t("allEnabled")}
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

export function HomebrewPanel({ campaignId, isOwner, edition = "PF1E" }: { campaignId: number; isOwner: boolean; edition?: EditionCode }) {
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
      items: toItems(fromCards(homebrew.data?.items), locale),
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

  if (homebrew.loading) return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-40" />)}</div>;
  if (homebrew.error) return <ErrorState message={homebrew.error} onRetry={homebrew.reload} />;

  return (
    <div>
      <p className="mb-5 max-w-2xl text-ink-soft">
        {t("intro")} {isOwner ? t("ownerNote") : t("playerNote")}
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KINDS.map((kind) => (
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
                    <Link href={itemHref(kind, item.id, edition)} className="min-w-0 flex-1 truncate font-semibold hover:text-moss-700">{item.name}</Link>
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
          edition={edition}
          enabledIds={new Set(adding ? groups[adding].map((i) => i.id) : [])}
          onClose={() => setAdding(null)}
          onChanged={homebrew.reload}
        />
      ) : null}
    </div>
  );
}
