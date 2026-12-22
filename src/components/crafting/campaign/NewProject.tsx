"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { calculateInCampaign, createProject } from "@/api/craftingCampaignApi";
import { listRulesets } from "@/api/craftingRulesetsApi";
import { Alert, Button, Checkbox, Field, Input, Select, Spinner, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { withProfile } from "@/lib/crafting/campaign";
import { RulesetApiProvider } from "@/lib/crafting/rulesetApi";
import { getErrorMessage } from "@/lib/errors";
import type { MagicCraftRequest, MundaneCraftRequest } from "@/types/crafting";
import type { CampaignCalculation, CrafterProfile, ProjectDetail, ProjectKind } from "@/types/craftingCampaign";
import type { CraftCategory } from "../CategoryStep";
import { MagicWizard } from "../MagicWizard";
import { MundaneWizard } from "../MundaneWizard";
import { PoisonWizard } from "../PoisonWizard";
import { CraftReview } from "./CraftReview";

type Draft = { kind: ProjectKind; req: MundaneCraftRequest | MagicCraftRequest; name: string };

/**
 * Nueva fabricación: el personaje, el asistente de siempre y, al final, la revisión en la campaña (el servidor
 * aplica el perfil del fabricante, los libros de la campaña y los requisitos del libro) antes de guardar el
 * borrador. Se puede calcular con un conjunto de reglas personalizado: los propios del director o los que el
 * director le mandó al jugador en esta campaña.
 */
export function NewProject({ campaignId, profiles, onCreated, dm = false }: {
  campaignId: number;
  profiles: CrafterProfile[];
  onCreated: (d: ProjectDetail) => void;
  /** Quien pide dirige la campaña: puede usar sus propios conjuntos. */
  dm?: boolean;
}) {
  const t = useTranslations("crafting.campaign.new");
  const tc = useTranslations("crafting");
  const [characterId, setCharacterId] = useState<number | null>(profiles[0]?.characterId ?? null);
  const [category, setCategory] = useState<CraftCategory>("mundane");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [useProfile, setUseProfile] = useState(true);
  const [calc, setCalc] = useState<CampaignCalculation | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rulesetId, setRulesetId] = useState<number | null>(null);
  const profile = profiles.find((p) => p.characterId === characterId) ?? null;
  const allRulesets = useAsync(listRulesets, []);
  const rulesets = useMemo(() => (allRulesets.data ?? []).filter((r) => (r.mine ? dm : r.sharedIn.some((c) => c.campaignId === campaignId))),
    [allRulesets.data, dm, campaignId]);
  const ruleset = rulesets.find((r) => r.id === rulesetId) ?? null;

  useEffect(() => {
    if (characterId === null && profiles[0]) setCharacterId(profiles[0].characterId);
  }, [profiles, characterId]);

  // La revisión se recalcula al cambiar de personaje o de «usar el perfil».
  useEffect(() => {
    if (!draft || characterId === null) return;
    let cancelled = false;
    const req = useProfile && profile?.exists ? withProfile(draft.req) : draft.req;
    setLoading(true);
    setCalcError(null);
    calculateInCampaign(campaignId, draft.kind === "MUNDANE"
      ? { characterId, kind: "MUNDANE", mundane: req as MundaneCraftRequest, rulesetId }
      : { characterId, kind: "MAGIC", magic: req as MagicCraftRequest, rulesetId })
      .then((r) => !cancelled && setCalc(r))
      .catch((err) => !cancelled && (setCalc(null), setCalcError(getErrorMessage(err))))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [draft, characterId, useProfile, profile?.exists, campaignId, rulesetId]);

  if (!profiles.length) return <Alert tone="info">{t("noCharacters")}</Alert>;

  const use = (kind: ProjectKind) => (req: MundaneCraftRequest | MagicCraftRequest) => {
    setDraft({ kind, req, name: "" });
    setCalc(null);
  };

  const save = async () => {
    if (!draft || characterId === null) return;
    const req = useProfile && profile?.exists ? withProfile(draft.req) : draft.req;
    const name = draft.name.trim() || calc?.mundane?.item?.name || calc?.magic?.item?.name || t("defaultName");
    setSaving(true);
    try {
      const d = await createProject(campaignId, draft.kind === "MUNDANE"
        ? { characterId, kind: "MUNDANE", name, mundane: req as MundaneCraftRequest, rulesetId }
        : { characterId, kind: "MAGIC", name, magic: req as MagicCraftRequest, rulesetId });
      toast.success(t("saved"));
      setDraft(null);
      onCreated(d);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const useLabel = t("use");
  return (
    <div className="flex flex-col gap-5">
      <Field label={t("character")}>
        {(f) => (
          <Select id={f.id} value={characterId ?? ""} onChange={(e) => setCharacterId(Number(e.target.value))}>
            {profiles.map((p) => (
              <option key={p.characterId} value={p.characterId}>
                {p.characterName}{p.npc ? ` (${t("npc")})` : ""}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {profile && !profile.exists ? <Alert tone="info">{t("noProfile")}</Alert> : null}
      {rulesets.length ? (
        <Field label={t("ruleset")} hint={t("rulesetHint")}>
          {(f) => (
            <Select
              id={f.id}
              aria-describedby={f.describedBy}
              value={rulesetId ?? ""}
              disabled={Boolean(draft)}
              onChange={(e) => setRulesetId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">{t("officialRules")}</option>
              {rulesets.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          )}
        </Field>
      ) : null}
      {ruleset ? (
        <Alert tone="warning" title={t("rulesetActive", { name: ruleset.name })}>
          {t("rulesetCounts", { replaced: ruleset.replaced, disabled: ruleset.disabled, added: ruleset.added })}
        </Alert>
      ) : null}

      {draft ? (
        <section aria-labelledby="crafting-review" className="flex flex-col gap-4">
          <h3 id="crafting-review" className="font-display text-lg font-semibold">{t("review")}</h3>
          {profile?.exists ? (
            <Checkbox label={t("useProfile")} description={t("useProfileHint")} checked={useProfile} onChange={(e) => setUseProfile(e.target.checked)} />
          ) : null}
          <Field label={t("name")} hint={t("nameHint")}>
            {(f) => <Input id={f.id} aria-describedby={f.describedBy} maxLength={200} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}
          </Field>
          {loading ? <Spinner /> : null}
          {calcError ? <Alert tone="error">{calcError}</Alert> : null}
          {calc ? (
            <CraftReview calc={calc} chargeLabel={t("charge")} />
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button onClick={save} loading={saving} disabled={!calc} icon="check">{t("save")}</Button>
            <Button variant="secondary" onClick={() => setDraft(null)}>{t("backToWizard")}</Button>
          </div>
        </section>
      ) : (
        <RulesetApiProvider rulesetId={rulesetId}>
        <div key={rulesetId ?? "oficial"}>
          {category === "magic" || category === "repair" ? (
            <MagicWizard key={category} repair={category === "repair"} onCategory={setCategory} onUse={use("MAGIC")} useLabel={useLabel} />
          ) : category === "poison" ? (
            <PoisonWizard onCategory={setCategory} onUse={use("MUNDANE")} useLabel={useLabel} />
          ) : category === "cursed" ? (
            <div className="flex flex-col gap-3">
              <Alert tone="info">{t("cursedNotProject")}</Alert>
              <div><Button variant="secondary" onClick={() => setCategory("mundane")}>{tc("back")}</Button></div>
            </div>
          ) : (
            <MundaneWizard key={category} material={category === "material"} onCategory={setCategory} onUse={use("MUNDANE")} useLabel={useLabel} />
          )}
        </div>
        </RulesetApiProvider>
      )}
    </div>
  );
}
