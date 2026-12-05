import type { Metadata } from "next";
import { cache } from "react";
import { mapApiFeatToUI, type ApiFeat } from "@/api/featsApi";
import { metaDescription, parseId, serverGet } from "@/lib/serverApi";
import { FeatView } from "./FeatView";

type Props = { params: Promise<{ id: string }> };

/** Una sola petición por render, compartida entre la página y los metadatos. */
const loadFeat = cache(async (id: number) => {
  const raw = await serverGet<ApiFeat>(`/api/feats/${id}`);
  // Mismo formato que getFeatById en el navegador.
  return raw ? mapApiFeatToUI(raw) : undefined;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const feat = id ? await loadFeat(id) : undefined;
  return feat ? { title: feat.name, description: metaDescription(feat.description || feat.benefit) } : {};
}

/** La dote se trae en el servidor para que el texto llegue en el HTML; la ficha es interactiva. */
export default async function FeatPage({ params }: Props) {
  const id = parseId((await params).id) ?? 0;
  const feat = id ? await loadFeat(id) : undefined;
  return <FeatView id={id} initialFeat={feat} />;
}
