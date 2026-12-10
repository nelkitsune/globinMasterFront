"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { createStore, useStore } from "zustand";
import { getCampaignById } from "@/api/campaignsApi";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { getCampaignCombat, type CampaignCombat, type CombatMeta } from "@/lib/iniciativa/campaignCombat";
import { connectLocalCombat } from "@/lib/iniciativa/localCombat";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import { Alert, Button, ConfirmDialog, ErrorState, LoadingState, toast } from "@/components/ui";
import { GestorIniciativa } from "./GestorIniciativa";
import { IniciativaProvider } from "./IniciativaContext";

/** Para leer el estado con useStore cuando todavía no hay combate (los hooks no pueden ser condicionales). */
const FALLBACK_META = createStore<CombatMeta>()(() => ({ load: "idle", save: "idle", version: null, updatedAt: null, error: null }));

/** Lee ?campana= de la URL. Es solo contexto: el backend decide si se puede usar. */
export function useCampaignParam(): number | null {
  const value = Number(useSearchParams().get("campana"));
  return Number.isInteger(value) && value > 0 ? value : null;
}

function SaveStatus({ combat }: { combat: CampaignCombat }) {
  const t = useTranslations("initiative");
  const save = useStore(combat.meta, (m) => m.save);
  if (save === "idle") return null;
  if (save === "error") {
    return (
      <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-blood">
        {t("saveError")}
        <Button size="sm" variant="secondary" icon="refresh" onClick={() => void combat.flush()}>{t("retry")}</Button>
      </p>
    );
  }
  return (
    <p role="status" className="text-sm text-ink-faint">
      {save === "saved" ? t("saved") : t("saving")}
    </p>
  );
}

function CampaignCombatView({ campaignId, embedded }: { campaignId: number; embedded: boolean }) {
  const t = useTranslations("initiative");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id);
  const enabled = hydrated && isAuthenticated;
  const campaign = useAsync(() => getCampaignById(campaignId), [campaignId], { enabled });
  const isOwner = !!campaign.data && campaign.data.ownerId === userId;
  const readOnly = !!campaign.data && !campaign.data.active;
  const combat = isOwner ? getCampaignCombat(campaignId) : null;
  const load = useStore(combat?.meta ?? FALLBACK_META, (m) => m.load);
  const loadError = useStore(combat?.meta ?? FALLBACK_META, (m) => m.error);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (!combat) return;
    combat.readOnly = readOnly;
    void combat.load();
  }, [combat, readOnly]);

  if (hydrated && !isAuthenticated) {
    const next = `${pathname}${search ? `?${search}` : ""}`;
    return (
      <Alert tone="info">
        <p>{t("loginRequired")}</p>
        <Link href={`${ROUTES.login}?next=${encodeURIComponent(next)}`} className="mt-2 inline-block font-semibold text-moss-700 underline">
          {t("login")}
        </Link>
      </Alert>
    );
  }
  if (!enabled || campaign.loading || (combat && (load === "idle" || load === "loading"))) {
    return <LoadingState label={tc("loading")} />;
  }
  if (campaign.error || !campaign.data) {
    return <Alert tone="error">{campaign.error ?? t("onlyDirector")}</Alert>;
  }
  if (!isOwner || load === "forbidden") return <Alert tone="info">{t("onlyDirector")}</Alert>;
  if (!combat) return null;
  if (load === "error") {
    return <ErrorState message={loadError ?? t("loadError")} onRetry={() => void combat.load(true)} />;
  }

  const startOver = async () => {
    setResetting(true);
    try {
      await combat.startOver();
      toast.success(t("startOverDone"));
      setConfirmReset(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  return (
    <IniciativaProvider store={combat.store} readOnly={readOnly}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-display text-lg font-bold">{t("campaignCombat", { name: campaign.data.name })}</p>
        <Link href={ROUTES.campaign(campaignId)} className="text-sm font-semibold text-moss-700 hover:underline">
          {t("goToCampaign")}
        </Link>
      </div>
      {readOnly ? (
        <Alert tone="info" className="mb-4">{t("archivedReadOnly")}</Alert>
      ) : (
        <p className="mb-4 text-sm text-ink-faint">{t("campaignNote")}</p>
      )}
      <GestorIniciativa
        embedded={embedded}
        status={<SaveStatus combat={combat} />}
        extraActions={
          readOnly ? undefined : (
            <Button variant="ghost" icon="refresh" onClick={() => setConfirmReset(true)}>{t("startOver")}</Button>
          )
        }
      />
      <ConfirmDialog
        open={confirmReset}
        title={t("startOverTitle")}
        description={t("startOverDescription")}
        confirmLabel={t("startOver")}
        tone="danger"
        loading={resetting}
        onCancel={() => setConfirmReset(false)}
        onConfirm={startOver}
      />
    </IniciativaProvider>
  );
}

function LocalCombatView({ embedded }: { embedded: boolean }) {
  const t = useTranslations("initiative");
  useEffect(() => {
    void connectLocalCombat();
  }, []);
  return (
    <>
      <p className="mb-4 text-sm text-ink-faint">{t("localNote")}</p>
      <GestorIniciativa embedded={embedded} />
    </>
  );
}

/**
 * El gestor de iniciativa listo para usar en la página, en una ventana flotante o en una ventana
 * independiente. Sin campaña muestra el combate local; con campaña, el guardado en el backend
 * (solo para su director).
 */
export function IniciativaTool({ campaignId, embedded = false }: { campaignId?: number | null; embedded?: boolean }) {
  return campaignId ? <CampaignCombatView campaignId={campaignId} embedded={embedded} /> : <LocalCombatView embedded={embedded} />;
}
