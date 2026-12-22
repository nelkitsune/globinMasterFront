"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { calculateMagic, calculateMundane } from "@/api/craftingApi";
import { Alert, ButtonLink, EmptyState, LoadingState, PageHeader } from "@/components/ui";
import { decodeShare, type SharePayload } from "@/lib/crafting/share";
import { getErrorMessage } from "@/lib/errors";
import { ROUTES } from "@/lib/routes";
import type { MagicCraftRequest, MagicCraftResult, MundaneCraftRequest, MundaneCraftResult } from "@/types/crafting";
import { CalcResultView } from "./CalcResultView";
import { ResultActions } from "./ResultActions";

type State =
  | { status: "loading" }
  | { status: "invalid" }
  | { status: "error"; payload: SharePayload; message: string }
  | { status: "ok"; payload: SharePayload; mundane: MundaneCraftResult | null; magic: MagicCraftResult | null };

/**
 * /herramientas/fabricacion/compartido#d=… (Etapa 7, D-48). El pedido viene en el fragmento, que el navegador no manda
 * al servidor: se lee acá y se calcula con los endpoints públicos, con las reglas de hoy. No se guarda nada.
 */
export function SharedCraft() {
  const t = useTranslations("crafting.standalone.shared");
  const locale = useLocale();
  const [hash, setHash] = useState<string | null>(null);
  const [state, setState] = useState<State>({ status: "loading" });

  // El fragmento solo existe en el navegador; cambia si se pega otro enlace en la misma pestaña.
  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    if (hash === null) return;
    const payload = decodeShare(hash);
    if (!payload) {
      setState({ status: "invalid" });
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });
    const run = payload.kind === "MUNDANE"
      ? calculateMundane(payload.request as MundaneCraftRequest).then((r) => ({ mundane: r, magic: null }))
      : calculateMagic(payload.request as MagicCraftRequest).then((r) => ({ mundane: null, magic: r }));
    run
      .then((r) => !cancelled && setState({ status: "ok", payload, ...r }))
      .catch((err) => !cancelled && setState({ status: "error", payload, message: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [hash, locale]);

  const header = (
    <PageHeader title={t("title")} description={t("description")} back={{ href: ROUTES.tools.crafting, label: t("back") }} />
  );

  if (state.status === "loading") return <>{header}<LoadingState /></>;
  if (state.status === "invalid") {
    return (
      <>
        {header}
        <EmptyState
          icon="alert"
          title={t("invalidTitle")}
          description={t("invalidDescription")}
          action={<ButtonLink href={ROUTES.tools.crafting}>{t("openTool")}</ButtonLink>}
        />
      </>
    );
  }
  if (state.status === "error") {
    return <>{header}<Alert tone="error" title={t("errorTitle")}>{state.message}</Alert></>;
  }

  const result = state.mundane ?? state.magic;
  const name = state.payload.name ?? result?.item?.name ?? null;
  return (
    <>
      {header}
      <div className="flex flex-col gap-6">
        {name ? <h2 className="font-display text-2xl font-bold">{name}</h2> : null}
        <p data-print-hide="" className="text-sm text-ink-soft">{t("recalculated")}</p>
        <CalcResultView mundane={state.mundane} magic={state.magic} />
        <ResultActions
          outcome={{ kind: state.payload.kind, request: state.payload.request, draft: null, suggestedName: name, rules: result?.rules ?? [] }}
          name={name}
        />
      </div>
    </>
  );
}
