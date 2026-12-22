"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { updateCraftingSettings, updateCraftingSources } from "@/api/craftingCampaignApi";
import { Alert, Button, Checkbox, Field, Select, toast } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";
import type { CraftingSettings, PlayerStart, RollMode } from "@/types/craftingCampaign";
import { CraftRules } from "../CraftRules";

/**
 * «Fuentes y reglas»: cómo empiezan los jugadores, cómo se tiran las pruebas y qué libros usa la campaña. Lo
 * cambia solo el director; los jugadores lo ven. Debajo, las reglas de fabricación con su página.
 */
export function CraftingSettingsView({ campaignId, settings, canEdit, onSaved }: {
  campaignId: number;
  settings: CraftingSettings;
  canEdit: boolean;
  onSaved: (s: CraftingSettings) => void;
}) {
  const t = useTranslations("crafting.campaign.settings");
  const [playerStart, setPlayerStart] = useState<PlayerStart>(settings.playerStart);
  const [allowTake10, setAllowTake10] = useState(settings.allowTake10);
  const [rollMode, setRollMode] = useState<RollMode>(settings.rollMode);
  const [books, setBooks] = useState<string[]>(settings.sources.filter((b) => b.enabled).map((b) => b.code));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPlayerStart(settings.playerStart);
    setAllowTake10(settings.allowTake10);
    setRollMode(settings.rollMode);
    setBooks(settings.sources.filter((b) => b.enabled).map((b) => b.code));
  }, [settings]);

  const save = async () => {
    setBusy(true);
    try {
      let s = await updateCraftingSettings(campaignId, { playerStart, allowTake10, rollMode, version: settings.version });
      if (settings.sources.length) s = await updateCraftingSources(campaignId, books);
      onSaved(s);
      toast.success(t("saved"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <fieldset disabled={!canEdit || busy} className="flex flex-col gap-4">
        <legend className="font-display text-lg font-semibold">{t("title")}</legend>
        {!canEdit ? <Alert tone="info">{t("readOnly")}</Alert> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("playerStart")}>
            {(f) => (
              <Select id={f.id} value={playerStart} onChange={(e) => setPlayerStart(e.target.value as PlayerStart)}>
                {(["WITH_APPROVAL", "ALWAYS", "NEVER"] as const).map((v) => <option key={v} value={v}>{t(`playerStartOptions.${v}`)}</option>)}
              </Select>
            )}
          </Field>
          <Field label={t("rollMode")}>
            {(f) => (
              <Select id={f.id} value={rollMode} onChange={(e) => setRollMode(e.target.value as RollMode)}>
                {(["BOTH", "SERVER", "MANUAL"] as const).map((v) => <option key={v} value={v}>{t(`rollModeOptions.${v}`)}</option>)}
              </Select>
            )}
          </Field>
        </div>
        <Checkbox label={t("allowTake10")} checked={allowTake10} onChange={(e) => setAllowTake10(e.target.checked)} />
        {settings.sources.length ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-semibold">{t("books")}</legend>
            {settings.sources.map((b) => (
              <Checkbox
                key={b.code}
                label={b.title}
                checked={books.includes(b.code)}
                onChange={(e) => setBooks((cur) => (e.target.checked ? [...cur, b.code] : cur.filter((c) => c !== b.code)))}
              />
            ))}
            {!books.length ? <p className="text-sm text-blood">{t("booksEmpty")}</p> : null}
          </fieldset>
        ) : null}
        {canEdit ? (
          <div><Button onClick={save} loading={busy} disabled={settings.sources.length > 0 && !books.length} icon="check">{t("save")}</Button></div>
        ) : null}
      </fieldset>
      <CraftRules />
    </div>
  );
}
