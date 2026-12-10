"use client";

import { useParams } from "next/navigation";
import ProtectedRoute from "@/components/ProtectedRoute";
import { WalletView } from "@/components/treasury/WalletView";

/** Un monedero de la tesorería de la campaña. Qué se ve y qué se puede hacer lo decide el backend. */
export default function CampaignWalletPage() {
  const params = useParams<{ id: string; walletId: string }>();
  const campaignId = Number(params.id);
  const walletId = Number(params.walletId);
  return (
    <ProtectedRoute>
      <WalletView key={`${campaignId}-${walletId}`} campaignId={campaignId} walletId={walletId} />
    </ProtectedRoute>
  );
}
