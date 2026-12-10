"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { addNote, deleteNote, listNotes, updateNote } from "@/api/characterSheetApi";
import type { CharacterNote, NoteVisibility } from "@/types/characters";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { defaultVisibility, visibilityTone, writableVisibilities } from "@/lib/characters/noteVisibility";
import { Alert, Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, IconButton, Input, Modal, Select, Skeleton, Textarea, toast } from "@/components/ui";

type Props = {
  campaignId: number;
  characterId: number;
  viewerIsDm: boolean;
  /** Si el personaje tiene jugador: el director solo puede escribirle notas "con el jugador" en ese caso. */
  characterHasPlayer: boolean;
  readOnly: boolean;
  onCount?: (n: number) => void;
};

/**
 * Notas del personaje en esta campaña. El backend solo devuelve las que el usuario puede leer
 * (por ejemplo, el director nunca recibe las personales ni las de "solo jugadores").
 */
export function NotesPanel({ campaignId, characterId, viewerIsDm, characterHasPlayer, readOnly, onCount }: Props) {
  const t = useTranslations("characterSheet.notes");
  const format = useFormatter();
  const notes = useAsync(() => listNotes(campaignId, characterId), [campaignId, characterId]);
  const [editing, setEditing] = useState<CharacterNote | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [removing, setRemoving] = useState<CharacterNote | null>(null);
  const [busy, setBusy] = useState(false);
  const list = notes.data ?? [];

  useEffect(() => {
    if (notes.data) onCount?.(notes.data.length);
  }, [notes.data, onCount]);

  const onSaved = (saved: CharacterNote) =>
    notes.setData((prev = []) => (prev.some((n) => n.id === saved.id) ? prev.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...prev]));

  const confirmRemove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await deleteNote(campaignId, characterId, removing.id);
      notes.setData((prev = []) => prev.filter((n) => n.id !== removing.id));
      toast.success(t("removed"));
      setRemoving(null);
    } catch (err) {
      toast.error(getErrorMessage(err, t("removeError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-ink-soft">{viewerIsDm ? t("introDm") : t("intro")}</p>
        {!readOnly ? <Button icon="plus" onClick={() => { setEditing(null); setFormOpen(true); }}>{t("add")}</Button> : null}
      </div>

      {notes.loading ? (
        <div className="flex flex-col gap-2">{Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : notes.error ? (
        <ErrorState message={notes.error} onRetry={notes.reload} />
      ) : list.length === 0 ? (
        <EmptyState icon="scroll" title={t("emptyTitle")} description={readOnly ? undefined : t("empty")} />
      ) : (
        <ul className="flex flex-col gap-3" aria-label={t("listLabel")}>
          {list.map((n) => (
            <li key={n.id}>
              <article className="rounded-[var(--radius-card)] border border-line bg-paper p-4" aria-labelledby={`nota-${n.id}`}>
                <header className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 id={`nota-${n.id}`} className="text-lg font-semibold break-words">{n.title}</h3>
                    <p className="text-sm text-ink-faint">
                      {t("byline", {
                        author: n.authorUsername ?? t("deletedAuthor"),
                        date: format.dateTime(new Date(n.createdAt), { dateStyle: "medium", timeStyle: "short" }),
                      })}
                      {n.updatedAt !== n.createdAt ? ` · ${t("edited")}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge tone={visibilityTone(n.visibility)}>{t(`visibility.${n.visibility}`)}</Badge>
                    {n.canEdit ? <IconButton icon="edit" size="sm" label={t("edit", { title: n.title })} onClick={() => { setEditing(n); setFormOpen(true); }} /> : null}
                    {n.canDelete ? <IconButton icon="trash" size="sm" variant="danger" label={t("remove", { title: n.title })} onClick={() => setRemoving(n)} /> : null}
                  </div>
                </header>
                <p className="whitespace-pre-line break-words text-ink-soft">{n.content}</p>
              </article>
            </li>
          ))}
        </ul>
      )}

      <NoteFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        campaignId={campaignId}
        characterId={characterId}
        note={editing}
        options={writableVisibilities(viewerIsDm, characterHasPlayer)}
        initialVisibility={defaultVisibility(viewerIsDm)}
        onSaved={onSaved}
      />
      <ConfirmDialog
        open={removing !== null}
        title={t("removeTitle", { title: removing?.title ?? "" })}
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
  note: CharacterNote | null;
  options: NoteVisibility[];
  initialVisibility: NoteVisibility;
  onSaved: (n: CharacterNote) => void;
};

function NoteFormModal({ open, onClose, campaignId, characterId, note, options, initialVisibility, onSaved }: FormProps) {
  const t = useTranslations("characterSheet.notes");
  const tc = useTranslations("common");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<NoteVisibility>(initialVisibility);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(note?.title ?? "");
    setContent(note?.content ?? "");
    setVisibility(note?.visibility ?? initialVisibility);
    setErrors({});
    setError(null);
  }, [open, note, initialVisibility]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = t("errors.title");
    if (!content.trim()) next.content = t("errors.content");
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const req = { title: title.trim(), content: content.trim(), visibility };
    setSaving(true);
    setError(null);
    try {
      const saved = note ? await updateNote(campaignId, characterId, note.id, req) : await addNote(campaignId, characterId, req);
      onSaved(saved);
      toast.success(note ? t("updated") : t("created"));
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  // Al editar se conserva la visibilidad actual aunque ya no esté entre las opciones.
  const choices = note && !options.includes(note.visibility) ? [note.visibility, ...options] : options;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="lg"
      title={note ? t("editTitle") : t("newTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-nota" loading={saving} loadingText={tc("saving")}>
            {note ? tc("saveChanges") : t("save")}
          </Button>
        </>
      }
    >
      <form id="form-nota" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Field label={t("title")} error={errors.title} required>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={150} value={title} onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: "" })); }} />}
        </Field>
        <Field label={t("content")} error={errors.content} required>
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} rows={6} maxLength={10000} value={content} onChange={(e) => { setContent(e.target.value); setErrors((x) => ({ ...x, content: "" })); }} />}
        </Field>
        <Field label={t("whoReads")} hint={t(`visibilityHint.${visibility}`)}>
          {(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} value={visibility} onChange={(e) => setVisibility(e.target.value as NoteVisibility)}>
              {choices.map((v) => <option key={v} value={v}>{t(`visibility.${v}`)}</option>)}
            </Select>
          )}
        </Field>
      </form>
    </Modal>
  );
}
