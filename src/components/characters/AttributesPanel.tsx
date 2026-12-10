"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { addAttribute, deleteAttribute, updateAttribute } from "@/api/characterSheetApi";
import type { AttributeValueType, CharacterAttribute } from "@/types/characters";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Badge, Button, Checkbox, ConfirmDialog, EmptyState, Field, Icon, IconButton, Input, Modal, Select, toast } from "@/components/ui";

type Props = {
  campaignId: number;
  characterId: number;
  attributes: CharacterAttribute[];
  /** Puede crear atributos públicos (quien creó el personaje, su jugador o el director). */
  canEdit: boolean;
  viewerIsDm: boolean;
  readOnly: boolean;
  onChange: (next: CharacterAttribute[]) => void;
};

const TYPES: AttributeValueType[] = ["TEXT", "NUMBER", "BOOLEAN"];

/** Atributos personalizados ("CA: 18", "Lealtad: alta"). Los secretos solo los ve el director. */
export function AttributesPanel({ campaignId, characterId, attributes, canEdit, viewerIsDm, readOnly, onChange }: Props) {
  const t = useTranslations("characterSheet.attributes");
  const [editing, setEditing] = useState<CharacterAttribute | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [removing, setRemoving] = useState<CharacterAttribute | null>(null);
  const [busy, setBusy] = useState(false);
  const canCreate = !readOnly && (canEdit || viewerIsDm);

  const display = (a: CharacterAttribute) =>
    a.valueType === "BOOLEAN" ? (a.value === "true" ? t("yes") : t("no")) : a.value;

  const confirmRemove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await deleteAttribute(campaignId, characterId, removing.id);
      onChange(attributes.filter((a) => a.id !== removing.id));
      toast.success(t("removed", { name: removing.name }));
      setRemoving(null);
    } catch (err) {
      toast.error(getErrorMessage(err, t("removeError")));
    } finally {
      setBusy(false);
    }
  };

  const onSaved = (saved: CharacterAttribute) => {
    const exists = attributes.some((a) => a.id === saved.id);
    const next = exists ? attributes.map((a) => (a.id === saved.id ? saved : a)) : [...attributes, saved];
    onChange([...next].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id));
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-ink-soft">{viewerIsDm ? t("introDm") : t("intro")}</p>
        {canCreate ? <Button icon="plus" onClick={() => { setEditing(null); setFormOpen(true); }}>{t("add")}</Button> : null}
      </div>

      {attributes.length === 0 ? (
        <EmptyState icon="scroll" title={t("emptyTitle")} description={canCreate ? t("emptyEditable") : t("empty")} />
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label={t("listLabel")}>
          {attributes.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-paper px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm text-ink-faint">
                  <span className="font-semibold text-ink-soft">{a.name}</span>
                  {a.dmOnly ? (
                    <Badge tone="blood"><Icon name="lock" size={12} /> {t("dmOnlyBadge")}</Badge>
                  ) : null}
                </p>
                <p className={a.valueType === "NUMBER" ? "tabular font-display text-xl font-bold" : "font-medium break-words whitespace-pre-line"}>
                  {display(a)}
                </p>
              </div>
              {a.canEdit ? (
                <div className="flex shrink-0 gap-0.5">
                  <IconButton icon="edit" size="sm" label={t("edit", { name: a.name })} onClick={() => { setEditing(a); setFormOpen(true); }} />
                  <IconButton icon="trash" size="sm" variant="danger" label={t("remove", { name: a.name })} onClick={() => setRemoving(a)} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <AttributeFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        campaignId={campaignId}
        characterId={characterId}
        attribute={editing}
        viewerIsDm={viewerIsDm}
        onSaved={onSaved}
      />
      <ConfirmDialog
        open={removing !== null}
        title={t("removeTitle", { name: removing?.name ?? "" })}
        description={t("removeDescription")}
        confirmLabel={t("removeConfirm")}
        loading={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}

type FormProps = {
  open: boolean;
  onClose: () => void;
  campaignId: number;
  characterId: number;
  attribute: CharacterAttribute | null;
  viewerIsDm: boolean;
  onSaved: (a: CharacterAttribute) => void;
};

function AttributeFormModal({ open, onClose, campaignId, characterId, attribute, viewerIsDm, onSaved }: FormProps) {
  const t = useTranslations("characterSheet.attributes");
  const tc = useTranslations("common");
  const [name, setName] = useState("");
  const [type, setType] = useState<AttributeValueType>("TEXT");
  const [value, setValue] = useState("");
  const [dmOnly, setDmOnly] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(attribute?.name ?? "");
    setType(attribute?.valueType ?? "TEXT");
    setValue(attribute?.value ?? "");
    setDmOnly(attribute?.dmOnly ?? false);
    setErrors({});
    setError(null);
  }, [open, attribute]);

  const changeType = (next: AttributeValueType) => {
    setType(next);
    if (next === "BOOLEAN") setValue("true");
    else if (type === "BOOLEAN") setValue("");
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = t("errors.name");
    if (type === "NUMBER" && !/^-?\d+([.,]\d+)?$/.test(value.trim())) next.value = t("errors.number");
    if (type === "TEXT" && !value.trim()) next.value = t("errors.value");
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const req = { name: name.trim(), value: value.trim(), valueType: type, dmOnly, displayOrder: attribute?.displayOrder ?? null };
    setSaving(true);
    setError(null);
    try {
      const saved = attribute
        ? await updateAttribute(campaignId, characterId, attribute.id, req)
        : await addAttribute(campaignId, characterId, req);
      onSaved(saved);
      toast.success(attribute ? t("updated") : t("created"));
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      title={attribute ? t("editTitle", { name: attribute.name }) : t("newTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-atributo" loading={saving} loadingText={tc("saving")}>
            {attribute ? tc("saveChanges") : t("add")}
          </Button>
        </>
      }
    >
      <form id="form-atributo" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
        <Field label={t("name")} error={errors.name} required>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={60} placeholder={t("namePlaceholder")} value={name} onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: "" })); }} />}
        </Field>
        <Field label={t("type")}>
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} value={type} onChange={(e) => changeType(e.target.value as AttributeValueType)}>
              {TYPES.map((v) => <option key={v} value={v}>{t(`types.${v}`)}</option>)}
            </Select>
          )}
        </Field>
        <Field label={t("value")} error={errors.value} required className="sm:col-span-2">
          {(p) =>
            type === "BOOLEAN" ? (
              <Select id={p.id} aria-describedby={p.describedBy} value={value} onChange={(e) => setValue(e.target.value)}>
                <option value="true">{t("yes")}</option>
                <option value="false">{t("no")}</option>
              </Select>
            ) : (
              <Input
                id={p.id}
                aria-describedby={p.describedBy}
                invalid={p.invalid}
                inputMode={type === "NUMBER" ? "decimal" : undefined}
                maxLength={500}
                value={value}
                onChange={(e) => { setValue(e.target.value); setErrors((x) => ({ ...x, value: "" })); }}
              />
            )
          }
        </Field>
        {viewerIsDm ? (
          <Checkbox
            className="sm:col-span-2"
            label={t("dmOnly")}
            description={t("dmOnlyHint")}
            checked={dmOnly}
            onChange={(e) => setDmOnly(e.target.checked)}
          />
        ) : null}
      </form>
    </Modal>
  );
}
