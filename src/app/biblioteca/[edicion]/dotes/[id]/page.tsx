import type { Metadata } from "next";
import { cache } from "react";
import { mapApiFeatToUI, type ApiFeat } from "@/api/featsApi";
import { checkItemEdition } from "@/components/codex/codexItemPage";
import { metaDescription, parseId, serverGet } from "@/lib/serverApi";
import type { CodexFeatDetail } from "@/types/codex";
import { FeatView } from "./FeatView";

type Props = { params: Promise<{ edicion: string; id: string }> };

/** Una sola petición por render, compartida entre la página y los metadatos. */
const loadFeat = cache(async (id: number) => {
  const raw = await serverGet<ApiFeat>(`/api/feats/${id}`);
  // Mismo formato que getFeatById en el navegador.
  return raw ? mapApiFeatToUI(raw) : undefined;
});
const loadCodex = cache((id: number) => serverGet<CodexFeatDetail>(`/api/codex/feats/${id}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const feat = id ? await loadFeat(id) : undefined;
  return feat ? { title: feat.name, description: metaDescription(feat.description || feat.benefit) } : {};
}

/** La dote se trae en el servidor para que el texto llegue en el HTML; la ficha es interactiva. */
export default async function FeatPage({ params }: Props) {
  const { edicion, id: raw } = await params;
  const id = parseId(raw) ?? 0;
  const [feat, codex] = id ? await Promise.all([loadFeat(id), loadCodex(id)]) : [undefined, undefined];
  checkItemEdition(edicion, "feats", id, codex?.item.edition ?? feat?.edition);
  return <FeatView id={id} slug={edicion} initialFeat={feat} initialCodex={codex} />;
}
