"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { calculateWithProfile, createDesign, listPersonalProfiles, updateDesign } from "@/api/craftingStandaloneApi";
import { Alert, Button, Field, Input, Modal, Select, Spinner, Textarea, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import type { MagicCraftRequest, MundaneCraftRequest } from "@/types/crafting";
import type { CraftOutcome, DesignBody, DesignSummary, StandaloneCalculation } from "@/types/craftingStandalone";
import { CraftReview } from "../campaign/CraftReview";

export const MAX_DESIGN_NAME = 200;
export const MAX_DESIGN_NOTE = 2000;

/** El diseño que se está editando: guardar lo actualiza (con su versión) o lo copia como uno nuevo. */
export interface DesignTarget {
  id: number;
  version: number;
  name: string;
  note: string | null;
  profileId: number | null;
}

/** El cuerpo del pedido según su tipo. */
export function designBody(outcome: CraftOutcome, extra: { name: string; note: string | null; profileId: number | null }): DesignBody {
  return {
    name: extra.name,
    note: extra.note,
    kind: outcome.kind,
    mundane: outcome.kind === "MUNDANE" ? (outcome.request as MundaneCraftRequest) : undefined,
    magic: outcome.kind === "MAGIC" ? (outcome.request as MagicCraftRequest) : undefined,
    draft: outcome.draft,
    profileId: extra.profileId,
  };
}

/**
 * Guardar un diseño (Etapa 7): nombre, nota y, si hay perfiles propios, cuál usar. Al elegir un perfil el servidor
 * recalcula y se ve lo mismo que al abrir el diseño después (D-46: el diseño guarda el pedido, no el resultado).
 */
export function SaveDesignDialog({ open, onClose, outcome, editing, initialName, initialNote, onSaved }: {
  open: boolean;
  onClose: () => void;
  outcome: CraftOutcome;
  editing?: DesignTarget | null;
  initialName?: string | null;
  initialNote?: string | null;
  /** El diseño guardado y la nota con la que quedó (el resumen no la trae). */
  onSaved: (d: DesignSummary, note: string | null) => void;
}) {
  const t = useTranslations("crafting.standalone.save");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [profileId, setProfileId] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [calc, setCalc] = useState<StandaloneCalculation | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);
  const profiles = useAsync(listPersonalProfiles, [], { enabled: open });

  // Al abrir, los datos del diseño que se edita o los sugeridos.
  useEffect(() => {
    if (!open) return;
    setName((editing?.name ?? initialName ?? outcome.suggestedName ?? "").slice(0, MAX_DESIGN_NAME));
    setNote(editing?.note ?? initialNote ?? "");
    setProfileId(editing?.profileId ? String(editing.profileId) : "");
    setNameError(null);
  }, [open, editing, initialName, initialNote, outcome.suggestedName]);

  // Recalcular con el perfil elegido. La clave evita recalcular si el padre arma otro objeto con el mismo pedido.
  const requestKey = JSON.stringify([outcome.kind, outcome.request]);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCalculating(true);
    const body = designBody(outcome, { name: "", note: null, profileId: profileId ? Number(profileId) : null });
    calculateWithProfile({ kind: body.kind, mundane: body.mundane, magic: body.magic, profileId: body.profileId })
      .then((c) => !cancelled && (setCalc(c), setCalcError(null)))
      .catch((err) => !cancelled && (setCalc(null), setCalcError(getErrorMessage(err))))
      .finally(() => !cancelled && setCalculating(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requestKey, profileId]);

  const save = async (asNew: boolean) => {
    const n = name.trim();
    if (!n) {
      setNameError(t("nameRequired"));
      return;
    }
    setBusy(true);
    try {
      const savedNote = note.trim() || null;
      const body = designBody(outcome, { name: n, note: savedNote, profileId: profileId ? Number(profileId) : null });
      const saved = editing && !asNew
        ? await updateDesign(editing.id, { ...body, version: editing.version })
        : await createDesign(body);
      toast.success(editing && !asNew ? t("updated") : t("saved"));
      onSaved(saved, savedNote);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const list = profiles.data ?? [];
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={editing ? t("titleEdit") : t("title")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>{t("cancel")}</Button>
          {editing ? <Button variant="secondary" onClick={() => save(true)} disabled={busy}>{t("saveAsNew")}</Button> : null}
          <Button onClick={() => save(false)} loading={busy} icon="check">{editing ? t("saveChanges") : t("submit")}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label={t("name")} required error={nameError ?? undefined}>
          {(p) => (
            <Input id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} maxLength={MAX_DESIGN_NAME} value={name}
              onChange={(e) => { setName(e.target.value); setNameError(null); }} />
          )}
        </Field>
        <Field label={t("note")} hint={t("noteHint", { max: MAX_DESIGN_NOTE })}>
          {(p) => <Textarea id={p.id} aria-describedby={p.describedBy} maxLength={MAX_DESIGN_NOTE} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        {list.length ? (
          <Field label={t("profile")} hint={t("profileHint")}>
            {(p) => (
              <Select id={p.id} aria-describedby={p.describedBy} value={profileId} onChange={(e) => setProfileId(e.target.value)}>
                <option value="">{t("noProfile")}</option>
                {list.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
              </Select>
            )}
          </Field>
        ) : null}
        {calculating && !calc ? <p className="flex items-center gap-2 text-sm text-ink-soft"><Spinner /> {t("recalculating")}</p> : null}
        {calcError ? <Alert tone="error">{calcError}</Alert> : null}
        {calc ? <CraftReview calc={calc} chargeLabel={t("charge")} personalLabel={t("personal")} /> : null}
      </div>
    </Modal>
  );
}
