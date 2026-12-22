"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { listShares, setShares } from "@/api/craftingRulesetsApi";
import { Alert, Badge, Button, Checkbox, EmptyState, ErrorState, LoadingState, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import type { ShareCampaign } from "@/types/craftingRulesets";

/**
 * Mandar el conjunto a jugadores de las campañas que dirige el dueño. Ellos lo usan para calcular y fabricar en esa
 * campaña, pero no lo pueden cambiar. Si un jugador deja la campaña, deja de recibirlo.
 */
export function SharePanel({ rulesetId }: { rulesetId: number }) {
  const t = useTranslations("crafting.custom.share");
  const shares = useAsync(() => listShares(rulesetId), [rulesetId]);

  if (shares.loading) return <LoadingState />;
  if (shares.error) return <ErrorState message={shares.error} onRetry={shares.reload} />;
  const list = shares.data ?? [];
  return (
    <div className="flex flex-col gap-4">
      <Alert tone="info">{t("hint")}</Alert>
      {!list.length ? (
        <EmptyState icon="users" headingLevel={3} title={t("noCampaigns")} description={t("noCampaignsHint")} />
      ) : (
        list.map((c) => <CampaignShare key={c.campaignId} rulesetId={rulesetId} campaign={c} onSaved={(l) => shares.setData(l)} />)
      )}
    </div>
  );
}

function CampaignShare({ rulesetId, campaign, onSaved }: {
  rulesetId: number;
  campaign: ShareCampaign;
  onSaved: (l: ShareCampaign[]) => void;
}) {
  const t = useTranslations("crafting.custom.share");
  const [chosen, setChosen] = useState<Set<number>>(() => new Set(campaign.players.filter((p) => p.shared).map((p) => p.userId)));
  const [saving, setSaving] = useState(false);
  const headingId = `share-${campaign.campaignId}`;

  useEffect(() => {
    setChosen(new Set(campaign.players.filter((p) => p.shared).map((p) => p.userId)));
  }, [campaign]);

  const dirty = campaign.players.some((p) => p.shared !== chosen.has(p.userId));

  const save = async () => {
    setSaving(true);
    try {
      onSaved(await setShares(rulesetId, campaign.campaignId, [...chosen]));
      toast.success(t("saved"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-paper p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id={headingId} className="font-semibold">{campaign.campaignName}</h3>
        {!campaign.active ? <Badge>{t("archived")}</Badge> : null}
      </div>
      {!campaign.players.length ? (
        <p className="text-sm text-ink-faint">{t("noPlayers")}</p>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">{t("players", { campaign: campaign.campaignName })}</legend>
          {campaign.players.map((p) => (
            <Checkbox
              key={p.userId}
              label={p.username}
              checked={chosen.has(p.userId)}
              onChange={(e) => {
                const next = new Set(chosen);
                if (e.target.checked) next.add(p.userId);
                else next.delete(p.userId);
                setChosen(next);
              }}
            />
          ))}
        </fieldset>
      )}
      {campaign.players.length ? (
        <div>
          <Button size="sm" icon="check" loading={saving} disabled={!dirty} onClick={save}>{t("save")}</Button>
        </div>
      ) : null}
    </section>
  );
}
