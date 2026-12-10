"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import type { TipoCombatiente } from "@/store/useIniciativaStore";
import { useIniciativa } from "./IniciativaContext";
import { Button, Field, Input, Modal, Select } from "@/components/ui";

/** Tipos en el orden del selector; los textos están en initiative.types.<tipo>. */
const TIPOS: TipoCombatiente[] = ["pj", "npc-enemigo", "npc-aliado", "npc-neutral"];

const EMPTY = { nombre: "", hp: "", iniciativa: "0", tipo: "pj" as TipoCombatiente, cantidad: "1" };

export function AgregarCombatienteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("initiative");
  const tc = useTranslations("common");
  const agregar = useIniciativa((s) => s.agregarALista);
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
    if (!form.nombre.trim()) next.nombre = t("errors.name");
    if (!Number.isFinite(hp) || hp < 0) next.hp = t("errors.hp");
    if (!Number.isFinite(iniciativa)) next.iniciativa = t("errors.initiative");
    if (!Number.isFinite(cantidad) || cantidad < 1 || cantidad > 30) next.cantidad = t("errors.quantity");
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
      title={t("add")}
      description={t("addDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={close}>{tc("cancel")}</Button>
          <Button type="submit" form="form-combatiente">{tc("add")}</Button>
        </>
      }
    >
      <form id="form-combatiente" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label={t("fields.name")} error={errors.nombre} required className="sm:col-span-2">
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus value={form.nombre} onChange={(e) => set("nombre", e.target.value)} placeholder={t("namePlaceholder")} />
          )}
        </Field>
        <Field label={t("fields.type")} className="sm:col-span-2">
          {(p) => (
            <Select id={p.id} value={form.tipo} onChange={(e) => set("tipo", e.target.value)}>
              {TIPOS.map((value) => (
                <option key={value} value={value}>{t(`types.${value}`)}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("fields.hp")} error={errors.hp} required>
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" min={0} value={form.hp} onChange={(e) => set("hp", e.target.value)} />
          )}
        </Field>
        <Field label={t("fields.initiative")} error={errors.iniciativa} hint={t("initiativeHint")}>
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" value={form.iniciativa} onChange={(e) => set("iniciativa", e.target.value)} />
          )}
        </Field>
        {form.tipo !== "pj" ? (
          <Field label={t("fields.quantity")} error={errors.cantidad}>
            {(p) => (
              <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="number" inputMode="numeric" min={1} max={30} value={form.cantidad} onChange={(e) => set("cantidad", e.target.value)} />
            )}
          </Field>
        ) : null}
      </form>
    </Modal>
  );
}
