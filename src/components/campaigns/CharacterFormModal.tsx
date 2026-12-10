"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { addCharacterToCampaign, createCharacter, updateCharacter } from "@/api/characterApi";
import type { MemberResponse } from "@/api/campaignsApi";
import type { CharacterCreateRequest, CharacterResponse } from "@/types/characters";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, Input, Modal, Select, Textarea } from "@/components/ui";

type Props = {
  open: boolean;
  onClose: () => void;
  campaignId: number;
  members: MemberResponse[];
  /** Personaje a editar; si no se pasa, se crea uno nuevo en la campaña. */
  character?: CharacterResponse | null;
  /**
   * Director: elige a quién pertenece (un jugador o nadie, PNJ). Si es false, el personaje es
   * de {@link selfUserId} al crearlo y, al editarlo, conserva su jugador (lo valida el backend).
   */
  canAssign: boolean;
  selfUserId?: number | null;
  onSaved: (saved: CharacterResponse) => void;
};

const NPC = "npc";

type Text = { race: string; characterClass: string; level: string; affiliation: string; location: string; description: string; extraInfo: string };
const EMPTY: Text = { race: "", characterClass: "", level: "", affiliation: "", location: "", description: "", extraInfo: "" };

/** Alta y edición de personajes de una campaña (PJ de un jugador o PNJ), con su ficha. */
export function CharacterFormModal({ open, onClose, campaignId, members, character, canAssign, selfUserId, onSaved }: Props) {
  const t = useTranslations("characterForm");
  const tc = useTranslations("common");
  const editing = Boolean(character);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState<string>(NPC);
  const [maxHp, setMaxHp] = useState("");
  const [initiative, setInitiative] = useState("0");
  const [text, setText] = useState<Text>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(character?.name ?? "");
    setOwner(character?.userId ? String(character.userId) : canAssign ? NPC : String(selfUserId ?? NPC));
    setMaxHp(character ? String(character.maxHp) : "");
    setInitiative(character ? String(character.baseInitiative) : "0");
    setText({
      race: character?.race ?? "",
      characterClass: character?.characterClass ?? "",
      level: character?.level != null ? String(character.level) : "",
      affiliation: character?.affiliation ?? "",
      location: character?.location ?? "",
      description: character?.description ?? "",
      extraInfo: character?.extraInfo ?? "",
    });
    setErrors({});
    setError(null);
  }, [open, character, canAssign, selfUserId]);

  const set = (key: keyof Text) => (value: string) => {
    setText((x) => ({ ...x, [key]: value }));
    setErrors((x) => ({ ...x, [key]: "" }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const hp = Number.parseInt(maxHp, 10);
    const ini = Number.parseInt(initiative, 10);
    const level = text.level.trim() === "" ? null : Number.parseInt(text.level, 10);
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = t("errors.name");
    if (!Number.isFinite(hp) || hp < 1) next.maxHp = t("errors.maxHp");
    if (!Number.isFinite(ini) || ini < -100 || ini > 100) next.baseInitiative = t("errors.initiative");
    if (level !== null && (!Number.isFinite(level) || level < 0 || level > 100)) next.level = t("errors.level");
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const userId = owner === NPC ? null : Number(owner);
    const payload: CharacterCreateRequest = {
      userId,
      name: name.trim(),
      maxHp: hp,
      baseInitiative: ini,
      isNpc: userId === null,
      race: text.race,
      characterClass: text.characterClass,
      level,
      affiliation: text.affiliation,
      location: text.location,
      description: text.description,
      extraInfo: text.extraInfo,
    };
    setSaving(true);
    setError(null);
    try {
      let saved: CharacterResponse;
      if (character) {
        saved = await updateCharacter(character.id, payload);
      } else {
        saved = await createCharacter(payload);
        await addCharacterToCampaign(saved.id, campaignId);
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  const textInput = (key: keyof Text, label: string, maxLength: number, className?: string) => (
    <Field label={label} error={errors[key]} className={className}>
      {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={maxLength} value={text[key]} onChange={(e) => set(key)(e.target.value)} />}
    </Field>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="lg"
      title={editing ? t("editTitle", { name: character?.name ?? "" }) : t("newTitle")}
      description={editing ? undefined : canAssign ? t("newDescription") : t("newOwnDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-personaje" loading={saving} loadingText={tc("saving")}>
            {editing ? tc("saveChanges") : t("create")}
          </Button>
        </>
      }
    >
      <form id="form-personaje" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
        <Field label={t("name")} error={errors.name} required className="sm:col-span-2">
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={100} value={name} onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: "" })); }} />}
        </Field>
        {canAssign ? (
          <Field label={t("owner")} hint={owner === NPC ? t("ownerNpcHint") : t("ownerPlayerHint")} className="sm:col-span-2">
            {(p) => (
              <Select id={p.id} aria-describedby={p.describedBy} value={owner} onChange={(e) => setOwner(e.target.value)}>
                <option value={NPC}>{t("nobody")}</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.username}</option>
                ))}
              </Select>
            )}
          </Field>
        ) : null}
        {textInput("race", t("race"), 80)}
        {textInput("characterClass", t("characterClass"), 80)}
        <Field label={t("level")} error={errors.level}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" min={0} max={100} value={text.level} onChange={(e) => set("level")(e.target.value)} />}
        </Field>
        <Field label={t("maxHp")} error={errors.maxHp} required>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" min={1} value={maxHp} onChange={(e) => { setMaxHp(e.target.value); setErrors((x) => ({ ...x, maxHp: "" })); }} />}
        </Field>
        <Field label={t("initiative")} error={errors.baseInitiative} hint={t("initiativeHint")}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" value={initiative} onChange={(e) => { setInitiative(e.target.value); setErrors((x) => ({ ...x, baseInitiative: "" })); }} />}
        </Field>
        {textInput("affiliation", t("affiliation"), 120)}
        {textInput("location", t("location"), 120, "sm:col-span-2")}
        <Field label={t("description")} error={errors.description} className="sm:col-span-2">
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={5000} rows={4} value={text.description} onChange={(e) => set("description")(e.target.value)} />}
        </Field>
        <Field label={t("extraInfo")} error={errors.extraInfo} hint={t("extraInfoHint")} className="sm:col-span-2">
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={5000} rows={3} value={text.extraInfo} onChange={(e) => set("extraInfo")(e.target.value)} />}
        </Field>
      </form>
    </Modal>
  );
}
