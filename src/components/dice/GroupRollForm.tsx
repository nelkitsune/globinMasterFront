"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { getErrorMessage } from "@/lib/errors";
import { newLocalKey } from "@/lib/dice/localHistory";
import type { GroupRollRequest, GroupTarget } from "@/types/dice";
import { Alert, Button, Checkbox, Field, IconButton, Input } from "@/components/ui";
import { FormulaField } from "./FormulaField";
import { hasInvalidModifier, ModifiersEditor, toModifiers, type ModifierRow } from "./ModifiersEditor";
import type { RollCharacterOption } from "./RollForm";

export const MAX_TARGETS = 30;

type Target = { key: string; characterId: number | null; name: string; mods: ModifierRow[]; open: boolean };

type Props = {
  characters: RollCharacterOption[];
  onRoll: (body: GroupRollRequest) => Promise<void>;
  disabled?: boolean;
};

/**
 * Tirada grupal del director: la misma fórmula para varios personajes (o nombres libres), más el
 * atributo numérico de cada ficha y los modificadores para todos y para cada uno.
 */
export function GroupRollForm({ characters, onRoll, disabled }: Props) {
  const t = useTranslations("dice");
  const [formula, setFormula] = useState("1d20");
  const [label, setLabel] = useState("");
  const [attribute, setAttribute] = useState("");
  const [common, setCommon] = useState<ModifierRow[]>([]);
  const [targets, setTargets] = useState<Target[]>([]);
  const [freeName, setFreeName] = useState("");
  const [secret, setSecret] = useState(false);
  const [inCombat, setInCombat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const full = targets.length >= MAX_TARGETS;
  const selected = (id: number) => targets.some((x) => x.characterId === id);
  const toggle = (c: RollCharacterOption, on: boolean) =>
    setTargets((list) =>
      on ? (list.length >= MAX_TARGETS ? list : [...list, { key: newLocalKey(), characterId: c.id, name: c.name, mods: [], open: false }])
         : list.filter((x) => x.characterId !== c.id)
    );
  const addFree = () => {
    const name = freeName.trim();
    if (!name || full) return;
    setTargets((list) => [...list, { key: newLocalKey(), characterId: null, name, mods: [], open: false }]);
    setFreeName("");
  };
  const patch = (key: string, p: Partial<Target>) => setTargets((list) => list.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formula.trim()) return setError(t("formulaRequired"));
    if (targets.length === 0) return setError(t("targetsRequired"));
    if (hasInvalidModifier(common) || targets.some((x) => hasInvalidModifier(x.mods))) return setError(t("modifierInvalid"));
    setBusy(true);
    setError(null);
    try {
      await onRoll({
        formula: formula.trim(),
        label: label.trim() || null,
        attributeName: attribute.trim() || null,
        visibility: secret ? "SECRET" : "PUBLIC",
        inCombat,
        modifiers: toModifiers(common),
        targets: targets.map<GroupTarget>((x) =>
          x.characterId != null ? { characterId: x.characterId, modifiers: toModifiers(x.mods) } : { name: x.name, modifiers: toModifiers(x.mods) }
        ),
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormulaField label={t("baseFormula")} value={formula} onChange={(v) => { setFormula(v); setError(null); }} error={error} disabled={disabled} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("label")}>
          {(p) => <Input id={p.id} maxLength={120} disabled={disabled} placeholder={t("groupLabelPlaceholder")} value={label} onChange={(e) => setLabel(e.target.value)} />}
        </Field>
        <Field label={t("attribute")} hint={t("attributeHint")}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} maxLength={60} disabled={disabled} placeholder={t("attributePlaceholder")} value={attribute} onChange={(e) => setAttribute(e.target.value)} />}
        </Field>
      </div>
      <ModifiersEditor rows={common} onChange={setCommon} owner={t("everyone")} disabled={disabled} />

      <fieldset className="flex flex-col gap-2" disabled={disabled}>
        <legend className="text-sm font-semibold text-ink">{t("targets", { n: targets.length, max: MAX_TARGETS })}</legend>
        {characters.length > 0 ? (
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {characters.map((c) => (
              <li key={c.id}>
                <Checkbox label={c.name} checked={selected(c.id)} disabled={!selected(c.id) && full} onChange={(e) => toggle(c, e.target.checked)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-faint">{t("noCharacters")}</p>
        )}
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <Input
              aria-label={t("freeTarget")}
              placeholder={t("freeTargetPlaceholder")}
              maxLength={100}
              value={freeName}
              onChange={(e) => setFreeName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addFree();
                }
              }}
            />
          </div>
          <Button type="button" variant="secondary" icon="plus" disabled={!freeName.trim() || full} onClick={addFree}>{t("addTarget")}</Button>
        </div>
      </fieldset>

      {targets.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-label={t("selectedTargets")}>
          {targets.map((x) => (
            <li key={x.key} className="rounded-[var(--radius-card)] border border-line p-2">
              <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 truncate font-semibold">{x.name}</p>
                <Button type="button" size="sm" variant="ghost" aria-expanded={x.open} onClick={() => patch(x.key, { open: !x.open })}>
                  {x.mods.length ? t("modifiersCount", { n: x.mods.length }) : t("modifiers")}
                  {/* El nombre accesible empieza con el texto visible (WCAG 2.5.3) y dice de quién es. */}
                  {" "}<span className="sr-only">{t("forTarget", { name: x.name })}</span>
                </Button>
                <IconButton icon="x" size="sm" label={t("removeTarget", { name: x.name })}
                  onClick={() => setTargets((list) => list.filter((y) => y.key !== x.key))} />
              </div>
              {x.open ? (
                <div className="mt-2">
                  <ModifiersEditor rows={x.mods} owner={x.name} onChange={(mods) => patch(x.key, { mods })} disabled={disabled} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-col gap-2">
        <Checkbox label={t("inCombat")} description={t("inCombatHint")} checked={inCombat} disabled={disabled} onChange={(e) => setInCombat(e.target.checked)} />
        <Checkbox label={t("secret")} description={t("secretHint")} checked={secret} disabled={disabled} onChange={(e) => setSecret(e.target.checked)} />
      </div>
      {attribute.trim() && !secret ? <Alert tone="info">{t("dmOnlyAttributeNote")}</Alert> : null}
      <Button type="submit" icon="dice" loading={busy} disabled={disabled} className="self-start">
        {t("rollGroup", { n: targets.length })}
      </Button>
    </form>
  );
}
