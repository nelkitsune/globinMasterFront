"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { listInventory, removeInventoryEntry } from "@/api/craftingCampaignApi";
import { ConfirmDialog, EmptyState, ErrorState, IconButton, Skeleton, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { ROUTES } from "@/lib/routes";
import type { InventoryEntry } from "@/types/craftingCampaign";

/** Objetos fabricados en la campaña (por personaje, si se pasa `characterId`). Quitar uno es del director. */
export function InventoryList({ campaignId, characterId, dm, reloadKey = 0 }: {
  campaignId: number;
  characterId?: number;
  dm: boolean;
  reloadKey?: number;
}) {
  const t = useTranslations("crafting.campaign.inventory");
  const inv = useAsync(() => listInventory(campaignId, characterId), [campaignId, characterId, reloadKey]);
  const [removing, setRemoving] = useState<InventoryEntry | null>(null);
  const [busy, setBusy] = useState(false);

  if (inv.loading) return <Skeleton className="h-24" />;
  if (inv.error) return <ErrorState message={inv.error} onRetry={inv.reload} />;
  const rows = inv.data ?? [];
  if (!rows.length) return <EmptyState icon="archive" title={t("empty")} headingLevel={3} />;

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await removeInventoryEntry(campaignId, removing.id);
      toast.success(t("removed"));
      setRemoving(null);
      inv.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{t("caption")}</caption>
        <thead>
          <tr className="border-b border-line text-ink-faint">
            <th scope="col" className="py-2 pr-3">{t("item")}</th>
            {characterId ? null : <th scope="col" className="py-2 pr-3">{t("character")}</th>}
            <th scope="col" className="py-2 pr-3">{t("quantity")}</th>
            <th scope="col" className="py-2 pr-3">{t("notes")}</th>
            {dm ? <th scope="col" className="py-2"><span className="sr-only">{t("actions")}</span></th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-line/60">
              <th scope="row" className="py-2 pr-3 font-semibold">
                {r.itemId ? <Link className="underline" href={ROUTES.codex.item("pf1", "items", r.itemId)}>{r.name}</Link> : r.name}
              </th>
              {characterId ? null : <td className="py-2 pr-3">{r.characterName}</td>}
              <td className="tabular py-2 pr-3">{r.quantity}</td>
              <td className="py-2 pr-3">{r.notes ?? ""}</td>
              {dm ? (
                <td className="py-2 text-right">
                  <IconButton icon="trash" variant="danger" label={t("remove", { name: r.name })} onClick={() => setRemoving(r)} />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
      <ConfirmDialog
        open={removing !== null}
        title={t("removeTitle")}
        description={t("removeDescription", { name: removing?.name ?? "" })}
        confirmLabel={t("removeConfirm")}
        tone="danger"
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={remove}
      />
    </>
  );
}
