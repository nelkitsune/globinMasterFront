"use client";

import { useParams } from "next/navigation";
import ProtectedRoute from "@/components/ProtectedRoute";
import { CharacterSheetView } from "@/components/characters/CharacterSheetView";

/** Ficha de un personaje dentro de una campaña. Qué se ve lo decide el backend según el rol. */
export default function CampaignCharacterPage() {
  const params = useParams<{ id: string; characterId: string }>();
  const campaignId = Number(params.id);
  const characterId = Number(params.characterId);
  return (
    <ProtectedRoute>
      <CharacterSheetView key={`${campaignId}-${characterId}`} campaignId={campaignId} characterId={characterId} />
    </ProtectedRoute>
  );
}
