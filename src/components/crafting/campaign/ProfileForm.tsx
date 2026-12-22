"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import { formatNumberMap, parseNumberMap } from "@/lib/crafting/campaign";
import { ALIGNMENTS, type Alignment, type CrafterProfileData, type NamedRef } from "@/types/craftingCampaign";
import { RefListPicker } from "./RefListPicker";

const num = (s: string) => (s.trim() === "" ? null : Number(s));

/**
 * Campos del perfil del fabricante y su validación. Lo usan el perfil de un personaje de campaña (Etapa 6) y los
 * perfiles propios de la herramienta sin campaña (Etapa 7). Cada uno decide qué hacer al guardar.
 */
export function ProfileForm({ data, feats: initialFeats, spells: initialSpells, legend, canEdit, busy, before, submitLabel,
  extraActions, onSubmit }: {
  data: CrafterProfileData | null;
  feats: NamedRef[];
  spells: NamedRef[];
  legend: string;
  canEdit: boolean;
  busy: boolean;
  /** Campos propios antes de los del perfil (el nombre de un perfil propio). */
  before?: ReactNode;
  submitLabel: string;
  extraActions?: ReactNode;
  /** Recibe los datos ya validados. */
  onSubmit: (data: CrafterProfileData) => void | Promise<void>;
}) {
  const t = useTranslations("crafting.campaign.profile");
  const d = data ?? {};
  const [casterLevel, setCasterLevel] = useState(String(d.casterLevel ?? ""));
  const [characterLevel, setCharacterLevel] = useState(String(d.characterLevel ?? ""));
  const [alignment, setAlignment] = useState<Alignment | "">(d.alignment ?? "");
  const [race, setRace] = useState(d.race ?? "");
  const [poisonUse, setPoisonUse] = useState(Boolean(d.poisonUse));
  const [bonuses, setBonuses] = useState(formatNumberMap(d.skillBonuses));
  const [ranks, setRanks] = useState(formatNumberMap(d.skillRanks));
  const [classes, setClasses] = useState(formatNumberMap(d.classLevels));
  const [feats, setFeats] = useState<NamedRef[]>(initialFeats);
  const [spells, setSpells] = useState<NamedRef[]>(initialSpells);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Otro perfil: el formulario vuelve a sus datos.
  useEffect(() => {
    const x = data ?? {};
    setCasterLevel(String(x.casterLevel ?? ""));
    setCharacterLevel(String(x.characterLevel ?? ""));
    setAlignment(x.alignment ?? "");
    setRace(x.race ?? "");
    setPoisonUse(Boolean(x.poisonUse));
    setBonuses(formatNumberMap(x.skillBonuses));
    setRanks(formatNumberMap(x.skillRanks));
    setClasses(formatNumberMap(x.classLevels));
    setFeats(initialFeats);
    setSpells(initialSpells);
    setErrors({});
  }, [data, initialFeats, initialSpells]);

  const submit = () => {
    const e: Record<string, string> = {};
    const b = parseNumberMap(bonuses);
    const r = parseNumberMap(ranks);
    const c = parseNumberMap(classes);
    if (b.invalid.length) e.bonuses = t("invalidLines", { lines: b.invalid.join(", ") });
    if (r.invalid.length) e.ranks = t("invalidLines", { lines: r.invalid.join(", ") });
    if (c.invalid.length) e.classes = t("invalidLines", { lines: c.invalid.join(", ") });
    const cl = num(casterLevel);
    const lvl = num(characterLevel);
    if (cl !== null && (!Number.isInteger(cl) || cl < 0 || cl > 40)) e.casterLevel = t("range", { min: 0, max: 40 });
    if (lvl !== null && (!Number.isInteger(lvl) || lvl < 1 || lvl > 40)) e.characterLevel = t("range", { min: 1, max: 40 });
    setErrors(e);
    if (Object.keys(e).length) return;
    void onSubmit({
      casterLevel: cl,
      characterLevel: lvl,
      alignment: alignment || null,
      race: race.trim() || null,
      poisonUse,
      skillBonuses: b.map,
      skillRanks: r.map,
      classLevels: c.map,
      featIds: feats.map((f) => f.id),
      spellIds: spells.map((s) => s.id),
    });
  };

  return (
    <>
      <fieldset disabled={!canEdit || busy} className="flex flex-col gap-4">
        <legend className="sr-only">{legend}</legend>
        {before}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("casterLevel")} error={errors.casterLevel}>
            {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={casterLevel} onChange={(e) => setCasterLevel(e.target.value)} />}
          </Field>
          <Field label={t("characterLevel")} error={errors.characterLevel}>
            {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" value={characterLevel} onChange={(e) => setCharacterLevel(e.target.value)} />}
          </Field>
          <Field label={t("alignment")}>
            {(p) => (
              <Select id={p.id} value={alignment} onChange={(e) => setAlignment(e.target.value as Alignment | "")}>
                <option value="">{t("unknown")}</option>
                {ALIGNMENTS.map((a) => <option key={a} value={a}>{t(`alignments.${a}`)}</option>)}
              </Select>
            )}
          </Field>
          <Field label={t("race")} hint={t("raceHint")}>
            {(p) => <Input id={p.id} aria-describedby={p.describedBy} value={race} onChange={(e) => setRace(e.target.value)} />}
          </Field>
        </div>
        <Checkbox label={t("poisonUse")} checked={poisonUse} onChange={(e) => setPoisonUse(e.target.checked)} />
        <div className="grid gap-4 md:grid-cols-3">
          <Field label={t("skillBonuses")} hint={t("skillBonusesHint")} error={errors.bonuses}>
            {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={bonuses} onChange={(e) => setBonuses(e.target.value)} />}
          </Field>
          <Field label={t("skillRanks")} hint={t("skillRanksHint")} error={errors.ranks}>
            {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={ranks} onChange={(e) => setRanks(e.target.value)} />}
          </Field>
          <Field label={t("classLevels")} hint={t("classLevelsHint")} error={errors.classes}>
            {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={classes} onChange={(e) => setClasses(e.target.value)} />}
          </Field>
        </div>
        <RefListPicker kind="feats" label={t("feats")} value={feats} onChange={setFeats} />
        <RefListPicker kind="spells" label={t("spells")} value={spells} onChange={setSpells} />
      </fieldset>
      {canEdit ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={submit} loading={busy} icon="check">{submitLabel}</Button>
          {extraActions}
        </div>
      ) : null}
    </>
  );
}
