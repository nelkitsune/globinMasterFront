"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { getErrorMessage } from "@/lib/errors";
import type { CampaignRollRequest } from "@/types/dice";
import { Button, Checkbox, Field, Input, Select } from "@/components/ui";
import { FormulaField } from "./FormulaField";
import { hasInvalidModifier, ModifiersEditor, toModifiers, type ModifierRow } from "./ModifiersEditor";

export type RollCharacterOption = { id: number; name: string };

type Props = {
  onRoll: (body: CampaignRollRequest) => Promise<void>;
  /** Solo en campaña: personajes con los que se puede tirar y si es el director. */
  campaign?: { characters: RollCharacterOption[]; isDm: boolean };
  disabled?: boolean;
};

/**
 * Tirada individual: fórmula, situación y modificadores con nombre. En campaña suma el personaje,
 * "durante el combate" y, para el director, la opción de tirada secreta.
 */
export function RollForm({ onRoll, campaign, disabled }: Props) {
  const t = useTranslations("dice");
  const [formula, setFormula] = useState("");
  const [label, setLabel] = useState("");
  const [mods, setMods] = useState<ModifierRow[]>([]);
  const [characterId, setCharacterId] = useState("");
  const [secret, setSecret] = useState(false);
  const [inCombat, setInCombat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formula.trim()) {
      setError(t("formulaRequired"));
      return;
    }
    if (hasInvalidModifier(mods)) {
      setError(t("modifierInvalid"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const body: CampaignRollRequest = { formula: formula.trim(), label: label.trim() || null, modifiers: toModifiers(mods) };
      if (campaign) {
        body.characterId = characterId ? Number(characterId) : null;
        body.visibility = campaign.isDm && secret ? "SECRET" : "PUBLIC";
        body.inCombat = inCombat;
      }
      await onRoll(body);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormulaField value={formula} onChange={(v) => { setFormula(v); setError(null); }} error={error} disabled={disabled} />
      <Field label={t("label")} hint={t("labelHint")}>
        {(p) => (
          <Input id={p.id} aria-describedby={p.describedBy} maxLength={120} disabled={disabled}
            placeholder={t("labelPlaceholder")} value={label} onChange={(e) => setLabel(e.target.value)} />
        )}
      </Field>
      {campaign ? (
        <Field label={t("character")}>
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} disabled={disabled} value={characterId} onChange={(e) => setCharacterId(e.target.value)}>
              <option value="">{t("noCharacter")}</option>
              {campaign.characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          )}
        </Field>
      ) : null}
      <ModifiersEditor rows={mods} onChange={setMods} disabled={disabled} />
      {campaign ? (
        <div className="flex flex-col gap-2">
          <Checkbox label={t("inCombat")} description={t("inCombatHint")} checked={inCombat} disabled={disabled}
            onChange={(e) => setInCombat(e.target.checked)} />
          {campaign.isDm ? (
            <Checkbox label={t("secret")} description={t("secretHint")} checked={secret} disabled={disabled}
              onChange={(e) => setSecret(e.target.checked)} />
          ) : null}
        </div>
      ) : null}
      <Button type="submit" icon="dice" loading={busy} disabled={disabled} className="self-start">
        {campaign?.isDm && secret ? t("rollSecret") : t("roll")}
      </Button>
    </form>
  );
}
