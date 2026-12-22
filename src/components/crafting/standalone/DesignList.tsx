"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge, Button, EmptyState, ErrorState, LoadingState, toast } from "@/components/ui";
import type { UseAsyncResult } from "@/hooks/useAsync";
import { importDesign, type ExportedDesign } from "@/lib/crafting/share";
import type { DesignSummary } from "@/types/craftingStandalone";
import { SaveDesignDialog } from "./SaveDesignDialog";

/**
 * Lista de diseños propios (Etapa 7). Importar un JSON exportado abre el diálogo de guardar con el pedido: el servidor
 * lo vuelve a calcular y lo valida antes de guardarlo.
 */
export function DesignList({ designs, onOpen }: {
  designs: UseAsyncResult<DesignSummary[]>;
  onOpen: (id: number) => void;
}) {
  const t = useTranslations("crafting.standalone.designs");
  const tk = useTranslations("crafting.standalone.kinds");
  const format = useFormatter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [imported, setImported] = useState<ExportedDesign | null>(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const r = importDesign(await file.text());
    if (!r.ok) {
      toast.error(t(r.error === "tooLarge" ? "importTooLarge" : "importInvalid"));
      return;
    }
    setImported(r.design);
  };

  const importButton = (
    <>
      <Button variant="secondary" onClick={() => fileRef.current?.click()} icon="plus">{t("import")}</Button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
    </>
  );

  let body;
  if (designs.loading) body = <LoadingState />;
  else if (designs.error || !designs.data) body = <ErrorState message={designs.error ?? ""} onRetry={designs.reload} />;
  else if (!designs.data.length) body = <EmptyState icon="scroll" title={t("emptyTitle")} description={t("emptyDescription")} />;
  else {
    body = (
      <ul className="flex flex-col gap-3">
        {designs.data.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => onOpen(d.id)}
              className="flex w-full flex-col gap-1 rounded-[var(--radius-card)] border border-line bg-paper p-4 text-left transition-colors hover:border-moss-400 hover:bg-moss-50"
            >
              <span className="font-display text-lg font-semibold">{d.name}</span>
              <span className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                <Badge>{tk(d.kind)}</Badge>
                {d.profileName ? <span>{t("profile", { name: d.profileName })}</span> : null}
                <span>{t("updated", { date: format.dateTime(new Date(d.updatedAt ?? d.createdAt), { dateStyle: "medium" }) })}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="disenos-titulo" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="disenos-titulo" className="font-display text-2xl font-bold">{t("title")}</h2>
        {importButton}
      </div>
      <p className="text-sm text-ink-soft">{t("intro")}</p>
      {body}
      {imported ? (
        <SaveDesignDialog
          open
          onClose={() => setImported(null)}
          outcome={{ kind: imported.kind, request: imported.request, draft: imported.draft, suggestedName: imported.name || null, rules: [] }}
          initialName={imported.name}
          initialNote={imported.note}
          onSaved={(d) => {
            setImported(null);
            designs.reload();
            onOpen(d.id);
          }}
        />
      ) : null}
    </section>
  );
}
