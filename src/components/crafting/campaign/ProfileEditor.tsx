"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { updateCrafterProfile, verifyCrafterProfile } from "@/api/craftingCampaignApi";
import { Alert, Badge, Button, toast } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";
import type { CrafterProfile, CrafterProfileData } from "@/types/craftingCampaign";
import { ProfileForm } from "./ProfileForm";

/**
 * Perfil del fabricante de un personaje (D-07): lo que el cálculo toma cuando el pedido no lo trae. Lo edita su
 * jugador (queda sin verificar) o el director (queda verificado).
 */
export function ProfileEditor({ campaignId, profile, dm, canEdit, onSaved }: {
  campaignId: number;
  profile: CrafterProfile;
  dm: boolean;
  canEdit: boolean;
  onSaved: (p: CrafterProfile) => void;
}) {
  const t = useTranslations("crafting.campaign.profile");
  const [busy, setBusy] = useState(false);

  const save = async (data: CrafterProfileData) => {
    setBusy(true);
    try {
      const saved = await updateCrafterProfile(campaignId, profile.characterId, data, profile.version);
      toast.success(t("saved"));
      onSaved(saved);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    try {
      onSaved(await verifyCrafterProfile(campaignId, profile.characterId, profile.version));
      toast.success(t("verifiedToast"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-lg font-semibold">{profile.characterName}</h3>
        {!profile.exists ? <Badge>{t("empty")}</Badge> : profile.verified ? (
          <Badge tone="moss">{t("verified", { by: profile.verifiedBy ?? "" })}</Badge>
        ) : (
          <Badge tone="brass">{t("unverified")}</Badge>
        )}
      </div>
      <Alert tone="info">{dm ? t("helpDm") : t("helpPlayer")}</Alert>
      <ProfileForm
        data={profile.data}
        feats={profile.feats}
        spells={profile.spells}
        legend={t("legend", { name: profile.characterName })}
        canEdit={canEdit}
        busy={busy}
        submitLabel={t("save")}
        onSubmit={save}
        extraActions={dm && profile.exists && !profile.verified ? (
          <Button variant="secondary" onClick={verify} disabled={busy} icon="shield">{t("verify")}</Button>
        ) : null}
      />
    </div>
  );
}
