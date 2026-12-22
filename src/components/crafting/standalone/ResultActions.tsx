"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Input, toast } from "@/components/ui";
import { ROUTES } from "@/lib/routes";
import { encodeShare, exportDesign, exportFileName } from "@/lib/crafting/share";
import { useAuthStore } from "@/store/useAuthStore";
import type { CraftOutcome, DesignSummary } from "@/types/craftingStandalone";
import { PrintSheet } from "./PrintSheet";
import { SaveDesignDialog, type DesignTarget } from "./SaveDesignDialog";

/** La URL absoluta de un enlace compartido, o null si el pedido no entra en una URL. */
export function shareUrl(outcome: Pick<CraftOutcome, "kind" | "request">, name?: string | null): string | null {
  const fragment = encodeShare({ kind: outcome.kind, request: outcome.request, name });
  return fragment ? `${window.location.origin}${ROUTES.tools.craftingShared}#${fragment}` : null;
}

/** Descarga un texto como archivo, sin pasar por el servidor. */
export function downloadText(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Acciones del resultado sin campaña (Etapa 7): guardar como diseño (con sesión), copiar un enlace con el pedido,
 * imprimir y exportar el JSON. La hoja para imprimir va acá, debajo del resultado.
 */
export function ResultActions({ outcome, name, note, editing, onSaved, hideSave = false }: {
  outcome: CraftOutcome;
  /** Nombre a mostrar (el del diseño); si no, el del objeto. */
  name?: string | null;
  note?: string | null;
  editing?: DesignTarget | null;
  onSaved?: (d: DesignSummary, note: string | null) => void;
  hideSave?: boolean;
}) {
  const t = useTranslations("crafting.standalone.actions");
  const user = useAuthStore((s) => s.user);
  const [saving, setSaving] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const linkId = useId();
  const title = name ?? outcome.suggestedName;

  const copyLink = async () => {
    const url = shareUrl(outcome, title);
    if (!url) {
      toast.error(t("linkTooLong"));
      return;
    }
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("linkCopied"));
    } catch {
      // Sin permiso para el portapapeles: el enlace queda a la vista para copiarlo a mano.
      toast.info(t("copyFailed"));
    }
  };

  const exportJson = () => {
    const n = title || t("defaultName");
    downloadText(exportFileName(n), exportDesign({ name: n, note: note ?? null, kind: outcome.kind, request: outcome.request, draft: outcome.draft }));
  };

  return (
    <>
      <div data-print-hide="" role="group" aria-label={t("label")} className="flex w-full flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          {user && !hideSave ? <Button onClick={() => setSaving(true)} icon="check">{editing ? t("saveEdit") : t("save")}</Button> : null}
          <Button variant="secondary" onClick={copyLink} icon="copy">{t("copyLink")}</Button>
          <Button variant="secondary" onClick={() => window.print()} icon="scroll">{t("print")}</Button>
          <Button variant="secondary" onClick={exportJson} icon="archive">{t("export")}</Button>
        </div>
        {!user && !hideSave ? <p className="text-sm text-ink-soft">{t("loginToSave")}</p> : null}
        {link ? (
          <div className="flex flex-col gap-1">
            <label htmlFor={linkId} className="text-sm font-semibold">{t("linkLabel")}</label>
            <Input id={linkId} readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          </div>
        ) : null}
      </div>
      <PrintSheet name={title} rules={outcome.rules} />
      {user && !hideSave ? (
        <SaveDesignDialog
          open={saving}
          onClose={() => setSaving(false)}
          outcome={outcome}
          editing={editing}
          initialName={name}
          initialNote={note}
          onSaved={(d, savedNote) => {
            setSaving(false);
            onSaved?.(d, savedNote);
          }}
        />
      ) : null}
    </>
  );
}
