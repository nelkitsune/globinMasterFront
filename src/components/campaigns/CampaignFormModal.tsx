"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { createCampaign, updateCampaign, type Campaign } from "@/api/campaignsApi";
import { ACCEPTED_IMAGE_TYPES, uploadCampaignImage, validateImageFile } from "@/api/imageUpload";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, Icon, Input, Modal, Select, Textarea, UploadProgress } from "@/components/ui";
import { EDITIONS, editionByCode } from "@/lib/codex/editions";
import type { EditionCode } from "@/types/content";

type FormState = { name: string; description: string; game_system: string; setting: string; edition: EditionCode };

/** Texto del campo "Sistema" que se propone para cada edición (el usuario lo puede cambiar). */
const SYSTEM_TEXT: Partial<Record<EditionCode, string>> = {
  PF1E: "Pathfinder 1e",
  PF2E_REMASTER: "Pathfinder 2e",
  DND5E_2014: "D&D 5e (2014)",
  DND5E_2024: "D&D 5e (2024)",
};

const toForm = (c?: Campaign | null): FormState => ({
  name: c?.name ?? "",
  description: c?.description ?? "",
  game_system: c?.game_system ?? "Pathfinder 1e",
  setting: c?.setting ?? "",
  edition: c?.edition ?? "PF1E",
});

type Props = {
  open: boolean;
  onClose: () => void;
  /** Si se pasa, el formulario edita esa campaña. */
  campaign?: Campaign | null;
  onSaved: (campaign: Campaign) => void;
};

/** Crear o editar una campaña, con portada opcional. */
export function CampaignFormModal({ open, onClose, campaign, onSaved }: Props) {
  const t = useTranslations("campaignForm");
  const tx = useTranslations("codex");
  const tc = useTranslations("common");
  const editing = Boolean(campaign);
  const [form, setForm] = useState<FormState>(toForm(campaign));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setForm(toForm(campaign));
    setErrors({});
    setError(null);
    setFile(null);
    setPreview(null);
  }, [open, campaign]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    try {
      validateImageFile(f);
      setFile(f);
      setPreview(URL.createObjectURL(f));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (name.length < 2 || name.length > 60) {
      setErrors({ name: t("nameLength") });
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      name,
      description: form.description.trim() || null,
      game_system: form.game_system.trim() || null,
      setting: form.setting.trim() || null,
      // La edición se fija al crear; el backend no la cambia después.
      ...(campaign ? {} : { edition: form.edition }),
    };
    try {
      let saved = campaign ? await updateCampaign(campaign.id, payload) : await createCampaign(payload);
      if (file) {
        try {
          setProgress(0);
          const { imageUrl } = await uploadCampaignImage(saved.id, file, { onProgress: setProgress });
          saved = { ...saved, imageUrl };
        } catch (err) {
          setError(t("imageFailed", { error: getErrorMessage(err) }));
          onSaved(saved);
          return;
        } finally {
          setProgress(null);
        }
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

  const currentImage = preview ?? campaign?.imageUrl ?? null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      size="lg"
      title={editing ? t("editTitle") : t("newTitle")}
      description={editing ? undefined : t("newDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{tc("cancel")}</Button>
          <Button type="submit" form="form-campana" loading={saving} loadingText={tc("saving")}>
            {editing ? tc("saveChanges") : t("create")}
          </Button>
        </>
      }
    >
      <form id="form-campana" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
        <Field label={t("name")} error={errors.name} required className="sm:col-span-2">
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={60} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={t("namePlaceholder")} />}
        </Field>
        <Field
          label={t("edition")}
          hint={editing ? t("editionLocked") : t("editionHint")}
          className="sm:col-span-2"
        >
          {(p) => (
            <Select
              id={p.id}
              aria-describedby={p.describedBy}
              value={form.edition}
              disabled={editing}
              onChange={(e) => {
                const next = e.target.value as EditionCode;
                // Si el texto del sistema era el propuesto para la edición anterior, se actualiza también.
                if (form.game_system === SYSTEM_TEXT[form.edition]) set("game_system", SYSTEM_TEXT[next] ?? form.game_system);
                set("edition", next);
              }}
            >
              {EDITIONS.map((ed) => (
                <option key={ed.code} value={ed.code}>{tx(`editions.${ed.code}`)}</option>
              ))}
              {editing && !editionByCode(form.edition) ? <option value={form.edition}>{form.edition}</option> : null}
            </Select>
          )}
        </Field>
        <Field label={t("system")} error={errors.game_system}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={120} value={form.game_system} onChange={(e) => set("game_system", e.target.value)} />}
        </Field>
        <Field label={t("setting")} error={errors.setting}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={120} value={form.setting} onChange={(e) => set("setting", e.target.value)} placeholder={t("settingPlaceholder")} />}
        </Field>
        <Field label={t("description")} error={errors.description} hint={t("descriptionHint")} className="sm:col-span-2">
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={500} rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />}
        </Field>

        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-semibold">{t("cover")}</p>
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-line bg-parchment text-ink-faint">
              {currentImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentImage} alt="" className="h-full w-full object-cover" />
              ) : (
                <Icon name="image" size={24} />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                className="sr-only"
                tabIndex={-1}
                aria-label={t("cover")}
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
              <Button variant="secondary" size="sm" icon="image" onClick={() => fileRef.current?.click()} disabled={saving}>
                {currentImage ? t("changeImage") : t("chooseImage")}
              </Button>
              <p className="text-xs text-ink-faint">{t("imageHint")}</p>
            </div>
          </div>
          <UploadProgress value={progress} className="mt-3" />
        </div>
      </form>
    </Modal>
  );
}
