"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createSpell, getSpellClasses, getSpellSchools, updateSpell, type Spell } from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Button, Checkbox, Field, IconButton, Input, Modal, Select, Textarea } from "@/components/ui";

type FormState = {
  name: string;
  originalName: string;
  schoolCode: string;
  subschoolId: string;
  castingTime: string;
  rangeText: string;
  areaText: string;
  target: string;
  durationText: string;
  savingThrow: string;
  spellResistance: boolean;
  componentsV: boolean;
  componentsS: boolean;
  componentsM: boolean;
  componentsF: boolean;
  componentsDf: boolean;
  materialDesc: string;
  focusDesc: string;
  divineFocusDesc: string;
  summary: string;
  description: string;
  source: string;
  classLevels: Record<string, number>;
};

const fromSpell = (s?: Spell | null): FormState => ({
  name: s?.name ?? "",
  originalName: s?.originalName ?? "",
  schoolCode: s?.schoolCode ?? "",
  subschoolId: s?.subschoolId ? String(s.subschoolId) : "",
  castingTime: s?.castingTime ?? "",
  rangeText: s?.rangeText ?? "",
  areaText: s?.areaText ?? "",
  target: s?.target ?? "",
  durationText: s?.durationText ?? "",
  savingThrow: s?.savingThrow ?? "",
  spellResistance: Boolean(s?.spellResistance),
  componentsV: Boolean(s?.componentsV),
  componentsS: Boolean(s?.componentsS),
  componentsM: Boolean(s?.componentsM),
  componentsF: Boolean(s?.componentsF),
  componentsDf: Boolean(s?.componentsDf),
  materialDesc: s?.materialDesc ?? "",
  focusDesc: s?.focusDesc ?? "",
  divineFocusDesc: s?.divineFocusDesc ?? "",
  summary: s?.summary ?? "",
  description: s?.description ?? "",
  source: s?.source ?? "",
  classLevels: { ...(s?.classLevels ?? {}) },
});

const orNull = (v: string) => (v.trim() ? v.trim() : null);

type Props = {
  open: boolean;
  onClose: () => void;
  /** Conjuro completo a editar; si no se pasa, se crea uno nuevo. */
  spell?: Spell | null;
  /** Texto que explica si el conjuro queda oficial o casero. */
  scopeNote: string;
  onSaved: (spell: Spell) => void;
};

/** Formulario de conjuro compartido por contenido casero y administración. */
export function SpellFormModal({ open, onClose, spell, scopeNote, onSaved }: Props) {
  const editing = Boolean(spell?.id);
  const classes = useAsync(getSpellClasses, [], { enabled: open });
  const schools = useAsync(getSpellSchools, [], { enabled: open });
  const [form, setForm] = useState<FormState>(fromSpell(spell));
  const [newClass, setNewClass] = useState("");
  const [newLevel, setNewLevel] = useState("1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(fromSpell(spell));
    setErrors({});
    setError(null);
    setNewClass("");
    setNewLevel("1");
  }, [open, spell]);

  const subschools = useMemo(
    () => schools.data?.find((s) => s.code === form.schoolCode)?.subschools ?? [],
    [schools.data, form.schoolCode]
  );
  const classNames = useMemo(() => Object.fromEntries((classes.data ?? []).map((c) => [c.code, c.name])), [classes.data]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const text = (key: keyof FormState, label: string, opts: { required?: boolean; placeholder?: string; max?: number; className?: string } = {}) => (
    <Field label={label} error={errors[key]} required={opts.required} className={opts.className}>
      {(p) => (
        <Input
          id={p.id}
          aria-describedby={p.describedBy}
          invalid={p.invalid}
          maxLength={opts.max}
          placeholder={opts.placeholder}
          value={form[key] as string}
          onChange={(e) => set(key, e.target.value as never)}
        />
      )}
    </Field>
  );

  const addClassLevel = () => {
    if (!newClass) return;
    set("classLevels", { ...form.classLevels, [newClass]: Number(newLevel) });
    setNewClass("");
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Escribí un nombre.";
    if (!form.schoolCode) next.schoolCode = "Elegí una escuela.";
    if (!form.description.trim()) next.description = "Escribí la descripción del efecto.";
    if (Object.keys(form.classLevels).length === 0) next.classLevels = "Agregá al menos una clase con su nivel.";
    if (Object.keys(next).length) {
      setErrors(next);
      setError("Revisá los campos marcados.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      originalName: form.originalName.trim() || form.name.trim(),
      schoolCode: form.schoolCode,
      subschoolId: form.subschoolId ? Number(form.subschoolId) : null,
      castingTime: orNull(form.castingTime),
      rangeText: orNull(form.rangeText),
      areaText: orNull(form.areaText),
      target: orNull(form.target),
      durationText: orNull(form.durationText),
      savingThrow: orNull(form.savingThrow),
      spellResistance: form.spellResistance,
      componentsV: form.componentsV,
      componentsS: form.componentsS,
      componentsM: form.componentsM,
      componentsF: form.componentsF,
      componentsDf: form.componentsDf,
      materialDesc: form.componentsM ? orNull(form.materialDesc) : null,
      focusDesc: form.componentsF ? orNull(form.focusDesc) : null,
      divineFocusDesc: form.componentsDf ? orNull(form.divineFocusDesc) : null,
      summary: orNull(form.summary),
      description: form.description.trim(),
      source: orNull(form.source),
      classLevels: form.classLevels,
    } as unknown as Spell;

    setSaving(true);
    setError(null);
    try {
      const saved = spell?.id ? await updateSpell(spell.id, payload) : await createSpell(payload);
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, "No se pudo guardar el conjuro."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="xl"
      title={editing ? `Editar ${spell?.name}` : "Nuevo conjuro"}
      description={scopeNote}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button type="submit" form="form-conjuro" loading={saving} loadingText="Guardando…">{editing ? "Guardar cambios" : "Crear conjuro"}</Button>
        </>
      }
    >
      <form id="form-conjuro" onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        {error ? <Alert tone="error">{error}</Alert> : null}

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 font-display text-lg font-bold">Identificación</legend>
          {text("name", "Nombre", { required: true, max: 255, placeholder: "Ej.: Bola de fuego" })}
          {text("originalName", "Nombre original", { max: 255, placeholder: "Ej.: Fireball" })}
          <Field label="Escuela" error={errors.schoolCode} required>
            {(p) => (
              <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.schoolCode} onChange={(e) => { set("schoolCode", e.target.value); set("subschoolId", ""); }}>
                <option value="">Elegí una escuela</option>
                {(schools.data ?? []).map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Subescuela">
            {(p) => (
              <Select id={p.id} value={form.subschoolId} disabled={subschools.length === 0} onChange={(e) => set("subschoolId", e.target.value)}>
                <option value="">Ninguna</option>
                {subschools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            )}
          </Field>
        </fieldset>

        <fieldset>
          <legend className="mb-1 font-display text-lg font-bold">Clases y nivel</legend>
          <p className="mb-3 text-sm text-ink-faint">Indicá qué clases pueden lanzarlo y en qué nivel.</p>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Clase" className="min-w-48 flex-1">
              {(p) => (
                <Select id={p.id} value={newClass} onChange={(e) => setNewClass(e.target.value)}>
                  <option value="">Elegí una clase</option>
                  {(classes.data ?? []).filter((c) => !(c.code in form.classLevels)).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </Select>
              )}
            </Field>
            <Field label="Nivel" className="w-24">
              {(p) => (
                <Select id={p.id} value={newLevel} onChange={(e) => setNewLevel(e.target.value)}>
                  {Array.from({ length: 10 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                </Select>
              )}
            </Field>
            <Button variant="secondary" icon="plus" onClick={addClassLevel} disabled={!newClass}>Agregar</Button>
          </div>
          {Object.keys(form.classLevels).length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {Object.entries(form.classLevels).map(([code, level]) => (
                <li key={code} className="inline-flex items-center gap-1 rounded-full border border-moss-200 bg-moss-50 py-0.5 pl-3 pr-1 text-sm font-semibold text-moss-800">
                  {classNames[code] ?? code} {level}
                  <IconButton
                    icon="x"
                    size="sm"
                    label={`Quitar ${classNames[code] ?? code}`}
                    className="h-6 w-6"
                    onClick={() => {
                      const next = { ...form.classLevels };
                      delete next[code];
                      set("classLevels", next);
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : null}
          {errors.classLevels ? <p className="mt-2 text-sm text-blood">{errors.classLevels}</p> : null}
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 font-display text-lg font-bold">Lanzamiento</legend>
          {text("castingTime", "Tiempo de lanzamiento", { max: 128, placeholder: "Ej.: 1 acción estándar" })}
          {text("rangeText", "Alcance", { max: 128, placeholder: "Ej.: Largo (400 pies + 40 pies/nivel)" })}
          {text("areaText", "Área", { max: 128, placeholder: "Ej.: Dispersión de 20 pies de radio" })}
          {text("target", "Objetivo", { max: 255, placeholder: "Ej.: Una criatura" })}
          {text("durationText", "Duración", { max: 128, placeholder: "Ej.: Instantánea" })}
          {text("savingThrow", "Tiro de salvación", { max: 128, placeholder: "Ej.: Reflejos mitad. Vacío si no tiene." })}
          <Checkbox className="sm:col-span-2" label="Permite resistencia a conjuros" checked={form.spellResistance} onChange={(e) => set("spellResistance", e.target.checked)} />
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-display text-lg font-bold">Componentes</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Checkbox label="Verbal (V)" checked={form.componentsV} onChange={(e) => set("componentsV", e.target.checked)} />
            <Checkbox label="Somático (S)" checked={form.componentsS} onChange={(e) => set("componentsS", e.target.checked)} />
            <Checkbox label="Material (M)" checked={form.componentsM} onChange={(e) => set("componentsM", e.target.checked)} />
            <Checkbox label="Foco (F)" checked={form.componentsF} onChange={(e) => set("componentsF", e.target.checked)} />
            <Checkbox label="Foco divino (FD)" checked={form.componentsDf} onChange={(e) => set("componentsDf", e.target.checked)} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {form.componentsM ? text("materialDesc", "Material", { max: 512, placeholder: "Ej.: Una pizca de azufre" }) : null}
            {form.componentsF ? text("focusDesc", "Foco", { max: 512 }) : null}
            {form.componentsDf ? text("divineFocusDesc", "Foco divino", { max: 512 }) : null}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 font-display text-lg font-bold">Descripción</legend>
          <Field label="Resumen" hint="Una línea que se muestra en los listados." error={errors.summary}>
            {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={512} value={form.summary} onChange={(e) => set("summary", e.target.value)} />}
          </Field>
          <Field label="Efecto completo" error={errors.description} required>
            {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} rows={7} value={form.description} onChange={(e) => set("description", e.target.value)} />}
          </Field>
          {text("source", "Fuente", { max: 128, placeholder: "Ej.: Reglas básicas, pág. 283" })}
        </fieldset>
      </form>
    </Modal>
  );
}
