"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { RuleCreateRequest, RuleResponse } from "@/types/rules";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, Input, Modal, Textarea } from "@/components/ui";

type Props = {
  open: boolean;
  onClose: () => void;
  rule?: RuleResponse | null;
  scopeNote: string;
  /** Guarda la regla (crear o editar) y devuelve el resultado. */
  save: (req: RuleCreateRequest, id?: number) => Promise<RuleResponse>;
  onSaved: (rule: RuleResponse) => void;
};

export function RuleFormModal({ open, onClose, rule, scopeNote, save, onSaved }: Props) {
  const [form, setForm] = useState({ name: "", originalName: "", description: "", books: "", pages: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: rule?.name ?? "",
      originalName: rule?.originalName ?? "",
      description: rule?.description ?? "",
      books: rule?.books ?? "",
      pages: rule?.pages ?? "",
    });
    setErrors({});
    setError(null);
  }, [open, rule]);

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Escribí un nombre.";
    if (!form.description.trim()) next.description = "Escribí la regla.";
    if (Object.keys(next).length) return setErrors(next);
    setSaving(true);
    setError(null);
    try {
      const saved = await save(
        {
          name: form.name.trim(),
          originalName: form.originalName.trim() || null,
          description: form.description.trim(),
          books: form.books.trim() || null,
          pages: form.pages.trim() || null,
        },
        rule?.id
      );
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, "No se pudo guardar la regla."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="lg"
      title={rule ? `Editar ${rule.name}` : "Nueva regla"}
      description={scopeNote}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button type="submit" form="form-regla" loading={saving} loadingText="Guardando…">{rule ? "Guardar cambios" : "Crear regla"}</Button>
        </>
      }
    >
      <form id="form-regla" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
        <Field label="Nombre" error={errors.name} required>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={200} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ej.: Flanqueo" />}
        </Field>
        <Field label="Nombre original" error={errors.originalName}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={200} value={form.originalName} onChange={(e) => set("originalName", e.target.value)} placeholder="Ej.: Flanking" />}
        </Field>
        <Field label="Regla" error={errors.description} required className="sm:col-span-2">
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} rows={8} value={form.description} onChange={(e) => set("description", e.target.value)} />}
        </Field>
        <Field label="Libro" error={errors.books}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={200} value={form.books} onChange={(e) => set("books", e.target.value)} placeholder="Ej.: Reglas básicas" />}
        </Field>
        <Field label="Páginas" error={errors.pages}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={100} value={form.pages} onChange={(e) => set("pages", e.target.value)} placeholder="Ej.: 197" />}
        </Field>
      </form>
    </Modal>
  );
}
