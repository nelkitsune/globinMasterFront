"use client";

import { useState, type FormEvent } from "react";
import { useIniciativaStore, type TipoCombatiente } from "@/store/useIniciativaStore";
import { Button, Field, Input, Modal, Select } from "@/components/ui";

export const TIPO_LABELS: Record<TipoCombatiente, string> = {
  pj: "Personaje jugador",
  "npc-enemigo": "Enemigo",
  "npc-aliado": "Aliado",
  "npc-neutral": "Neutral",
};

const EMPTY = { nombre: "", hp: "", iniciativa: "0", tipo: "pj" as TipoCombatiente, cantidad: "1" };

export function AgregarCombatienteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const agregar = useIniciativaStore((s) => s.agregarALista);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof EMPTY, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const close = () => {
    setForm(EMPTY);
    setErrors({});
    onClose();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const hp = Number.parseInt(form.hp, 10);
    const iniciativa = Number.parseInt(form.iniciativa, 10);
    const cantidad = form.tipo === "pj" ? 1 : Number.parseInt(form.cantidad, 10);
    const next: Record<string, string> = {};
    if (!form.nombre.trim()) next.nombre = "Escribí un nombre.";
    if (!Number.isFinite(hp) || hp < 0) next.hp = "Indicá los puntos de golpe (0 o más).";
    if (!Number.isFinite(iniciativa)) next.iniciativa = "Indicá el modificador (puede ser negativo).";
    if (!Number.isFinite(cantidad) || cantidad < 1 || cantidad > 30) next.cantidad = "Entre 1 y 30.";
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const base = Date.now();
    for (let i = 0; i < cantidad; i++) {
      agregar({
        id: base + i,
        nombre: cantidad > 1 ? `${form.nombre.trim()} ${i + 1}` : form.nombre.trim(),
        hp,
        hpMax: hp,
        iniciativa,
        tipo: form.tipo,
        estados: [],
      });
    }
    close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Agregar al combate"
      description="Los enemigos y aliados se pueden agregar en grupo: se numeran solos."
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancelar</Button>
          <Button type="submit" form="form-combatiente">Agregar</Button>
        </>
      }
    >
      <form id="form-combatiente" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" error={errors.nombre} required className="sm:col-span-2">
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus value={form.nombre} onChange={(e) => set("nombre", e.target.value)} placeholder="Ej.: Goblin arquero" />
          )}
        </Field>
        <Field label="Tipo" className="sm:col-span-2">
          {(p) => (
            <Select id={p.id} value={form.tipo} onChange={(e) => set("tipo", e.target.value)}>
              {Object.entries(TIPO_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Puntos de golpe" error={errors.hp} required>
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" min={0} value={form.hp} onChange={(e) => set("hp", e.target.value)} />
          )}
        </Field>
        <Field label="Modificador de iniciativa" error={errors.iniciativa} hint="Se suma a la tirada de d20.">
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" value={form.iniciativa} onChange={(e) => set("iniciativa", e.target.value)} />
          )}
        </Field>
        {form.tipo !== "pj" ? (
          <Field label="Cantidad" error={errors.cantidad}>
            {(p) => (
              <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" min={1} max={30} value={form.cantidad} onChange={(e) => set("cantidad", e.target.value)} />
            )}
          </Field>
        ) : null}
      </form>
    </Modal>
  );
}
