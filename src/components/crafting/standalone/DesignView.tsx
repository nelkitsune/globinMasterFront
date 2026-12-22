"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { createDesign, deleteDesign, getDesign } from "@/api/craftingStandaloneApi";
import { Alert, Badge, Button, ConfirmDialog, ErrorState, LoadingState, toast } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { readDraft } from "@/lib/crafting/share";
import { getErrorMessage } from "@/lib/errors";
import type { CraftOutcome, DesignDetail, WizardDraft } from "@/types/craftingStandalone";
import { CraftReview } from "../campaign/CraftReview";
import { CalcResultView } from "./CalcResultView";
import { ResultActions } from "./ResultActions";
import { MAX_DESIGN_NAME, designBody, type DesignTarget } from "./SaveDesignDialog";

/** El pedido de un diseño como lo deja un asistente, para compartirlo, exportarlo o duplicarlo. */
export function outcomeOf(d: DesignDetail): CraftOutcome {
  const calc = d.calculation;
  return {
    kind: d.design.kind,
    request: d.request,
    draft: readDraft(d.draft),
    suggestedName: d.design.name,
    rules: calc?.mundane?.rules ?? calc?.magic?.rules ?? [],
  };
}

/**
 * Ficha de un diseño guardado (Etapa 7): el resultado se recalcula al abrirla, con las reglas y el perfil de hoy. Se
 * puede editar en el asistente (si guardó el borrador), duplicar, compartir, imprimir, exportar y borrar.
 */
export function DesignView({ id, onBack, onEdit, onChanged, onOpen }: {
  id: number;
  onBack: () => void;
  onEdit: (draft: WizardDraft, target: DesignTarget) => void;
  /** Se borró o se duplicó: la lista se vuelve a pedir. */
  onChanged: () => void;
  onOpen: (id: number) => void;
}) {
  const t = useTranslations("crafting.standalone.view");
  const tk = useTranslations("crafting.standalone.kinds");
  const format = useFormatter();
  const detail = useAsync(() => getDesign(id), [id]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (detail.loading) return <LoadingState />;
  if (detail.error || !detail.data) return <ErrorState message={detail.error ?? ""} onRetry={detail.reload} />;
  const d = detail.data;
  const outcome = outcomeOf(d);
  const target: DesignTarget = { id: d.design.id, version: d.design.version, name: d.design.name, note: d.note, profileId: d.design.profileId };

  const duplicate = async () => {
    setBusy(true);
    try {
      const copy = await createDesign(designBody(outcome, {
        name: t("copyName", { name: d.design.name }).slice(0, MAX_DESIGN_NAME),
        note: d.note,
        profileId: d.design.profileId,
      }));
      toast.success(t("duplicated"));
      onChanged();
      onOpen(copy.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteDesign(d.design.id);
      toast.success(t("deleted"));
      setConfirming(false);
      onChanged();
      onBack();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const calc = d.calculation;
  return (
    <article className="flex flex-col gap-6" aria-labelledby="diseno-titulo">
      <div data-print-hide="">
        <Button variant="ghost" size="sm" onClick={onBack}>{t("back")}</Button>
      </div>
      <header className="flex flex-col gap-2">
        <h2 id="diseno-titulo" className="font-display text-2xl font-bold">{d.design.name}</h2>
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          <Badge>{tk(d.design.kind)}</Badge>
          <span>{d.design.profileName ? t("profile", { name: d.design.profileName }) : t("noProfile")}</span>
          <span>· {t("updated", { date: format.dateTime(new Date(d.design.updatedAt ?? d.design.createdAt), { dateStyle: "medium", timeStyle: "short" }) })}</span>
        </div>
        {d.note ? <p className="whitespace-pre-line">{d.note}</p> : null}
      </header>

      <div data-print-hide="" className="flex flex-wrap gap-3">
        {outcome.draft ? (
          <Button onClick={() => onEdit(outcome.draft as WizardDraft, target)} icon="edit">{t("edit")}</Button>
        ) : null}
        <Button variant="secondary" onClick={duplicate} disabled={busy} icon="copy">{t("duplicate")}</Button>
        <Button variant="danger" onClick={() => setConfirming(true)} disabled={busy} icon="trash">{t("delete")}</Button>
      </div>
      {!outcome.draft ? <p data-print-hide="" className="text-sm text-ink-soft">{t("noDraft")}</p> : null}

      {calc ? (
        <>
          <p data-print-hide="" className="text-sm text-ink-soft">{t("recalculated")}</p>
          <CraftReview calc={calc} chargeLabel={t("charge")} personalLabel={t("personal")} />
          <CalcResultView mundane={calc.mundane} magic={calc.magic} />
        </>
      ) : (
        <Alert tone="warning" title={t("calcErrorTitle")}>{d.calculationError ?? ""}</Alert>
      )}

      <ResultActions outcome={outcome} name={d.design.name} note={d.note} hideSave />

      <ConfirmDialog
        open={confirming}
        title={t("deleteTitle")}
        description={t("deleteDescription", { name: d.design.name })}
        confirmLabel={t("delete")}
        loading={busy}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </article>
  );
}
