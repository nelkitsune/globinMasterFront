"use client";

import { useEffect, useState, type FormEvent } from "react";
import { addCharacterToCampaign, createCharacter, updateCharacter } from "@/api/characterApi";
import type { MemberResponse } from "@/api/campaignsApi";
import type { CharacterResponse } from "@/types/characters";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, Input, Modal, Select } from "@/components/ui";

type Props = {
  open: boolean;
  onClose: () => void;
  campaignId: number;
  members: MemberResponse[];
  /** Personaje a editar; si no se pasa, se crea uno nuevo en la campaña. */
  character?: CharacterResponse | null;
  onSaved: () => void;
};

const NPC = "npc";

/** Alta y edición de personajes de una campaña (PJ de un jugador o PNJ). */
export function CharacterFormModal({ open, onClose, campaignId, members, character, onSaved }: Props) {
  const editing = Boolean(character);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState<string>(NPC);
  const [maxHp, setMaxHp] = useState("");
  const [initiative, setInitiative] = useState("0");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(character?.name ?? "");
    setOwner(character?.userId ? String(character.userId) : NPC);
    setMaxHp(character ? String(character.maxHp) : "");
    setInitiative(character ? String(character.baseInitiative) : "0");
    setErrors({});
    setError(null);
  }, [open, character]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const hp = Number.parseInt(maxHp, 10);
    const ini = Number.parseInt(initiative, 10);
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Escribí un nombre.";
    if (!Number.isFinite(hp) || hp < 1) next.maxHp = "Indicá los puntos de golpe (1 o más).";
    if (!Number.isFinite(ini) || ini < -100 || ini > 100) next.baseInitiative = "Entre -100 y 100.";
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const userId = owner === NPC ? null : Number(owner);
    const payload = { userId, name: name.trim(), maxHp: hp, baseInitiative: ini, isNpc: userId === null };
    setSaving(true);
    setError(null);
    try {
      if (character) {
        await updateCharacter(character.id, payload);
      } else {
        const created = await createCharacter(payload);
        await addCharacterToCampaign(created.id, campaignId);
      }
      onSaved();
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, "No se pudo guardar el personaje."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      title={editing ? `Editar a ${character?.name}` : "Nuevo personaje"}
      description={editing ? undefined : "Asignalo a un jugador o dejalo como personaje no jugador."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button type="submit" form="form-personaje" loading={saving} loadingText="Guardando…">
            {editing ? "Guardar cambios" : "Crear personaje"}
          </Button>
        </>
      }
    >
      <form id="form-personaje" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
        <Field label="Nombre" error={errors.name} required className="sm:col-span-2">
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={100} value={name} onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: "" })); }} />}
        </Field>
        <Field label="Pertenece a" hint={owner === NPC ? "Lo controla el director de juego." : "Lo controla este jugador."} className="sm:col-span-2">
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value={NPC}>Nadie: es un personaje no jugador</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>{m.username}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Puntos de golpe máximos" error={errors.maxHp} required>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" min={1} value={maxHp} onChange={(e) => { setMaxHp(e.target.value); setErrors((x) => ({ ...x, maxHp: "" })); }} />}
        </Field>
        <Field label="Modificador de iniciativa" error={errors.baseInitiative} hint="Destreza y otros bonificadores.">
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" value={initiative} onChange={(e) => { setInitiative(e.target.value); setErrors((x) => ({ ...x, baseInitiative: "" })); }} />}
        </Field>
      </form>
    </Modal>
  );
}
