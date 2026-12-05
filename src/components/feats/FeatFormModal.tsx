"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getFeats, getRawFeat, saveFeat, type ApiPrereqGroup, type Feat, type FeatType, type PrereqKind } from "@/api/featsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, IconButton, Input, LoadingState, Modal, Select, Textarea } from "@/components/ui";
import { FEAT_TYPES, featTypeLabel } from "./featDisplay";

const KIND_LABELS: Record<PrereqKind, string> = {
  FEAT: "Otra dote",
  ABILITY_SCORE: "Característica",
  BAB: "Ataque base",
  CHAR_LEVEL: "Nivel de personaje",
  CLASS_LEVEL: "Nivel de clase",
  CASTER_LEVEL: "Nivel de lanzador",
  SKILL_RANKS: "Rangos de habilidad",
  CAN_CAST: "Poder lanzar conjuros",
  KNOWN_SPELL: "Conocer un conjuro",
  RACE: "Raza",
  CLASS: "Clase",
  ALIGNMENT: "Alineamiento",
  SIZE: "Tamaño",
  DEITY: "Deidad",
  TAG: "Otro requisito",
};

const ABILITIES = [
  ["STR", "Fuerza"], ["DEX", "Destreza"], ["CON", "Constitución"],
  ["INT", "Inteligencia"], ["WIS", "Sabiduría"], ["CHA", "Carisma"],
] as const;

const NEEDS_VALUE: PrereqKind[] = ["ABILITY_SCORE", "BAB", "CHAR_LEVEL", "CLASS_LEVEL", "CASTER_LEVEL", "SKILL_RANKS", "CAN_CAST"];
const NEEDS_TARGET: PrereqKind[] = ["ABILITY_SCORE", "CLASS_LEVEL", "SKILL_RANKS", "KNOWN_SPELL", "RACE", "CLASS", "ALIGNMENT", "SIZE", "DEITY", "TAG"];

type Condition = { kind: PrereqKind; target: string; intValue: string; featId: number | null; featName: string };
type Group = { conditions: Condition[] };

const emptyCondition = (): Condition => ({ kind: "ABILITY_SCORE", target: "STR", intValue: "13", featId: null, featName: "" });

type FormState = {
  name: string;
  originalName: string;
  code: string;
  source: string;
  tipo: FeatType | "";
  descripcion: string;
  benefit: string;
  normal: string;
  special: string;
};

const EMPTY: FormState = { name: "", originalName: "", code: "", source: "", tipo: "", descripcion: "", benefit: "", normal: "", special: "" };

/** Código interno a partir del nombre: "Soltura con un arma" → "SOLTURA_CON_UN_ARMA". */
const toCode = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60);

function FeatPicker({ value, onPick, excludeId }: { value: { id: number | null; name: string }; onPick: (id: number, name: string) => void; excludeId?: number }) {
  const [query, setQuery] = useState(value.name);
  useEffect(() => setQuery(value.name), [value.name]);
  const q = useDebouncedValue(query.trim(), 300);
  const [open, setOpen] = useState(false);
  const results = useAsync(() => getFeats(0, 8, undefined, q), [q], { enabled: open && q.length >= 2 });
  const options = (results.data?.content ?? []).filter((f) => f.id !== excludeId);

  return (
    <div className="relative">
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder="Buscar dote…"
        aria-label="Dote requerida"
        invalid={!value.id && query.length > 0 && !open}
      />
      {open && q.length >= 2 && options.length > 0 ? (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-[var(--radius-control)] border border-line bg-paper py-1 shadow-[var(--shadow-float)]">
          {options.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-moss-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(f.id!, f.name);
                  setQuery(f.name);
                  setOpen(false);
                }}
              >
                {f.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ConditionRow({ c, onChange, onRemove, featId }: { c: Condition; onChange: (c: Condition) => void; onRemove: () => void; featId?: number }) {
  const needsValue = NEEDS_VALUE.includes(c.kind);
  const needsTarget = NEEDS_TARGET.includes(c.kind);
  return (
    <div className="grid grid-cols-[1fr_auto] items-start gap-2 sm:grid-cols-[12rem_1fr_6rem_auto]">
      <Select
        aria-label="Tipo de requisito"
        value={c.kind}
        onChange={(e) => {
          const kind = e.target.value as PrereqKind;
          onChange({ ...c, kind, target: kind === "ABILITY_SCORE" ? "STR" : "", intValue: NEEDS_VALUE.includes(kind) ? c.intValue : "", featId: null, featName: "" });
        }}
        className="col-span-1"
      >
        {(Object.keys(KIND_LABELS) as PrereqKind[]).map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
      </Select>
      <div className="order-3 col-span-2 sm:order-none sm:col-span-1">
        {c.kind === "FEAT" ? (
          <FeatPicker value={{ id: c.featId, name: c.featName }} excludeId={featId} onPick={(id, name) => onChange({ ...c, featId: id, featName: name })} />
        ) : c.kind === "ABILITY_SCORE" ? (
          <Select aria-label="Característica" value={c.target} onChange={(e) => onChange({ ...c, target: e.target.value })}>
            {ABILITIES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </Select>
        ) : needsTarget ? (
          <Input aria-label="Detalle del requisito" value={c.target} onChange={(e) => onChange({ ...c, target: e.target.value })} placeholder={c.kind === "SKILL_RANKS" ? "Habilidad" : c.kind === "CLASS_LEVEL" ? "Clase" : "Detalle"} />
        ) : (
          <span className="block h-10" />
        )}
      </div>
      <div className="order-4 sm:order-none">
        {needsValue ? (
          <Input aria-label="Valor" type="number" inputMode="numeric" value={c.intValue} onChange={(e) => onChange({ ...c, intValue: e.target.value })} placeholder="Valor" />
        ) : null}
      </div>
      <IconButton icon="trash" label="Quitar requisito" variant="danger" onClick={onRemove} className="order-2 sm:order-none" />
    </div>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  /** Id de la dote a editar; si no se pasa, se crea una nueva. */
  featId?: number | null;
  /** true en administración: la dote queda oficial. */
  official: boolean;
  scopeNote: string;
  onSaved: (feat: Feat) => void;
};

/** Formulario de dote compartido por contenido casero y administración. */
export function FeatFormModal({ open, onClose, featId, official, scopeNote, onSaved }: Props) {
  const editing = Boolean(featId);
  const raw = useAsync(() => getRawFeat(featId!), [featId, open], { enabled: open && editing });
  const [form, setForm] = useState<FormState>(EMPTY);
  const [groups, setGroups] = useState<Group[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setError(null);
    if (!editing) {
      setForm({ ...EMPTY, source: official ? "Reglas básicas" : "Casera" });
      setGroups([]);
    }
  }, [open, editing, official]);

  useEffect(() => {
    const f = raw.data;
    if (!open || !editing || !f) return;
    setForm({
      name: f.name ?? "",
      originalName: f.originalName ?? "",
      code: f.code ?? "",
      source: f.source ?? "",
      tipo: (f.tipo?.[0] as FeatType) ?? "",
      descripcion: f.descripcion ?? "",
      benefit: f.benefit ?? "",
      normal: f.normal ?? "",
      special: f.special ?? "",
    });
    setGroups(
      [...(f.prereqGroups ?? [])]
        .sort((a, b) => a.groupIndex - b.groupIndex)
        .map((g) => ({
          conditions: g.conditions.map((c) => ({
            kind: c.kind,
            target: c.target ?? "",
            intValue: c.intValue != null ? String(c.intValue) : "",
            featId: c.featId ?? null,
            featName: c.featId ? `Dote n.º ${c.featId}` : "",
          })),
        }))
    );
    // Nombres de las dotes requeridas, para mostrarlos en el buscador.
    const ids = [...new Set((f.prereqGroups ?? []).flatMap((g) => g.conditions.map((c) => c.featId)).filter((x): x is number => x != null))];
    Promise.all(ids.map((id) => getRawFeat(id).then((r) => [id, r.name] as const).catch(() => null))).then((pairs) => {
      const names = new Map(pairs.filter((p): p is readonly [number, string] => p !== null));
      setGroups((gs) => gs.map((g) => ({ conditions: g.conditions.map((c) => (c.featId && names.has(c.featId) ? { ...c, featName: names.get(c.featId)! } : c)) })));
    });
  }, [open, editing, raw.data]);

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const updateCondition = (gi: number, ci: number, c: Condition | null) =>
    setGroups((gs) =>
      gs
        .map((g, i) => (i !== gi ? g : { conditions: c ? g.conditions.map((x, j) => (j === ci ? c : x)) : g.conditions.filter((_, j) => j !== ci) }))
        .filter((g) => g.conditions.length > 0)
    );

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Escribí un nombre.";
    if (!form.benefit.trim()) next.benefit = "Escribí qué otorga la dote.";
    if (!form.source.trim()) next.source = "Indicá la fuente.";
    const invalidFeat = groups.some((g) => g.conditions.some((c) => c.kind === "FEAT" && !c.featId));
    if (Object.keys(next).length || invalidFeat) {
      setErrors(next);
      setError(invalidFeat ? "Elegí la dote requerida en cada requisito de tipo «Otra dote»." : "Revisá los campos marcados.");
      return;
    }
    const prereqGroups: ApiPrereqGroup[] = groups.map((g, i) => ({
      groupIndex: i,
      conditions: g.conditions.map((c) => ({
        kind: c.kind,
        target: c.kind === "FEAT" ? null : c.target.trim() || null,
        intValue: c.intValue.trim() ? Number.parseInt(c.intValue, 10) : null,
        featId: c.kind === "FEAT" ? c.featId : null,
      })),
    }));
    setSaving(true);
    setError(null);
    try {
      const saved = await saveFeat(featId ?? null, {
        name: form.name.trim(),
        originalName: form.originalName.trim() || form.name.trim(),
        code: form.code.trim() || toCode(form.name),
        source: form.source.trim(),
        benefit: form.benefit.trim(),
        descripcion: form.descripcion.trim() || null,
        normal: form.normal.trim() || null,
        special: form.special.trim() || null,
        tipo: form.tipo ? [form.tipo] : [],
        prereqGroups,
        official: editing ? undefined : official,
      });
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, "No se pudo guardar la dote."));
    } finally {
      setSaving(false);
    }
  };

  const area = (key: keyof FormState, label: string, opts: { required?: boolean; hint?: string; rows?: number; max?: number } = {}) => (
    <Field label={label} error={errors[key]} required={opts.required} hint={opts.hint} className="sm:col-span-2">
      {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} rows={opts.rows ?? 3} maxLength={opts.max} value={form[key]} onChange={(e) => set(key, e.target.value)} />}
    </Field>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="xl"
      title={editing ? `Editar ${form.name || "dote"}` : "Nueva dote"}
      description={scopeNote}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button type="submit" form="form-dote" loading={saving} loadingText="Guardando…" disabled={editing && raw.loading}>
            {editing ? "Guardar cambios" : "Crear dote"}
          </Button>
        </>
      }
    >
      {editing && raw.loading ? (
        <LoadingState label="Cargando la dote…" />
      ) : editing && raw.error ? (
        <Alert tone="error">{raw.error}</Alert>
      ) : (
        <form id="form-dote" onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
          {error ? <Alert tone="error">{error}</Alert> : null}
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-lg font-bold">Identificación</legend>
            <Field label="Nombre" error={errors.name} required>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={255} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ej.: Soltura con un arma" />}
            </Field>
            <Field label="Nombre original" error={errors.originalName}>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={255} value={form.originalName} onChange={(e) => set("originalName", e.target.value)} placeholder="Ej.: Weapon Focus" />}
            </Field>
            <Field label="Tipo">
              {(p) => (
                <Select id={p.id} value={form.tipo} onChange={(e) => set("tipo", e.target.value)}>
                  <option value="">General</option>
                  {FEAT_TYPES.map((t) => <option key={t} value={t}>{featTypeLabel(t)}</option>)}
                </Select>
              )}
            </Field>
            <Field label="Fuente" error={errors.source} required>
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={255} value={form.source} onChange={(e) => set("source", e.target.value)} />}
            </Field>
            <Field label="Código interno" error={errors.code} hint="Se genera a partir del nombre si lo dejás vacío." className="sm:col-span-2">
              {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={255} value={form.code} onChange={(e) => set("code", e.target.value)} placeholder={toCode(form.name) || "SOLTURA_CON_UN_ARMA"} />}
            </Field>
          </fieldset>

          <fieldset>
            <legend className="mb-1 font-display text-lg font-bold">Prerrequisitos</legend>
            <p className="mb-3 text-sm text-ink-faint">Dentro de cada grupo se exigen todos los requisitos. Si cargás varios grupos, alcanza con cumplir uno.</p>
            <div className="flex flex-col gap-3">
              {groups.map((g, gi) => (
                <div key={gi} className="rounded-[var(--radius-card)] border border-line bg-vellum/60 p-3">
                  <p className="mb-2 text-sm font-semibold text-ink-soft">{groups.length > 1 ? `Opción ${gi + 1}` : "Requisitos"}</p>
                  <div className="flex flex-col gap-2">
                    {g.conditions.map((c, ci) => (
                      <ConditionRow key={ci} c={c} featId={featId ?? undefined} onChange={(nc) => updateCondition(gi, ci, nc)} onRemove={() => updateCondition(gi, ci, null)} />
                    ))}
                  </div>
                  <Button variant="ghost" size="sm" icon="plus" className="mt-2" onClick={() => setGroups((gs) => gs.map((x, i) => (i === gi ? { conditions: [...x.conditions, emptyCondition()] } : x)))}>
                    Agregar requisito
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="secondary" size="sm" icon="plus" className="mt-3" onClick={() => setGroups((gs) => [...gs, { conditions: [emptyCondition()] }])}>
              {groups.length === 0 ? "Agregar prerrequisitos" : "Agregar otra opción"}
            </Button>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-lg font-bold">Texto</legend>
            {area("descripcion", "Descripción breve", { hint: "Una línea que resume la dote.", rows: 2 })}
            {area("benefit", "Beneficio", { required: true, rows: 5 })}
            {area("normal", "Normal", { hint: "Qué pasa sin la dote. Opcional." })}
            {area("special", "Especial", { hint: "Opcional, hasta 255 caracteres.", max: 255 })}
          </fieldset>
        </form>
      )}
    </Modal>
  );
}
