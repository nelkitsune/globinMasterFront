"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createCampaign, updateCampaign, type Campaign } from "@/api/campaignsApi";
import { ACCEPTED_IMAGE_TYPES, uploadCampaignImage, validateImageFile } from "@/api/imageUpload";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, Icon, Input, Modal, Textarea } from "@/components/ui";

type FormState = { name: string; description: string; game_system: string; setting: string };

const toForm = (c?: Campaign | null): FormState => ({
  name: c?.name ?? "",
  description: c?.description ?? "",
  game_system: c?.game_system ?? "Pathfinder 1e",
  setting: c?.setting ?? "",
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
  const editing = Boolean(campaign);
  const [form, setForm] = useState<FormState>(toForm(campaign));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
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
      setErrors({ name: "Usá entre 2 y 60 caracteres." });
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      name,
      description: form.description.trim() || null,
      game_system: form.game_system.trim() || null,
      setting: form.setting.trim() || null,
    };
    try {
      let saved = campaign ? await updateCampaign(campaign.id, payload) : await createCampaign(payload);
      if (file) {
        try {
          const { imageUrl } = await uploadCampaignImage(saved.id, file);
          saved = { ...saved, imageUrl };
        } catch (err) {
          setError(`La campaña se guardó, pero la portada no: ${getErrorMessage(err)}`);
          onSaved(saved);
          return;
        }
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setError(getErrorMessage(err, "No se pudo guardar la campaña."));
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
      title={editing ? "Editar campaña" : "Nueva campaña"}
      description={editing ? undefined : "Después vas a poder invitar a tus jugadores con un código."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button type="submit" form="form-campana" loading={saving} loadingText="Guardando…">
            {editing ? "Guardar cambios" : "Crear campaña"}
          </Button>
        </>
      }
    >
      <form id="form-campana" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {error ? <Alert tone="error" className="sm:col-span-2">{error}</Alert> : null}
        <Field label="Nombre" error={errors.name} required className="sm:col-span-2">
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} data-autofocus maxLength={60} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ej.: El ascenso de los señores de las runas" />}
        </Field>
        <Field label="Sistema" error={errors.game_system}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={120} value={form.game_system} onChange={(e) => set("game_system", e.target.value)} />}
        </Field>
        <Field label="Ambientación" error={errors.setting}>
          {(p) => <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={120} value={form.setting} onChange={(e) => set("setting", e.target.value)} placeholder="Ej.: Varisia" />}
        </Field>
        <Field label="Descripción" error={errors.description} hint="Hasta 500 caracteres." className="sm:col-span-2">
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={500} rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />}
        </Field>

        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-semibold">Portada</p>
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
              <input ref={fileRef} type="file" accept={ACCEPTED_IMAGE_TYPES} className="sr-only" tabIndex={-1} onChange={(e) => pickFile(e.target.files?.[0])} />
              <Button variant="secondary" size="sm" icon="image" onClick={() => fileRef.current?.click()} disabled={saving}>
                {currentImage ? "Cambiar imagen" : "Elegir imagen"}
              </Button>
              <p className="text-xs text-ink-faint">Opcional. JPG, PNG o WebP, hasta 5 MB.</p>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
