import { notFound, permanentRedirect } from "next/navigation";
import type { SpellClass } from "@/api/spellsApi";
import { editionBySlug } from "@/lib/codex/editions";
import { parseId, serverGet } from "@/lib/serverApi";
import { ROUTES } from "@/lib/routes";

type Props = { params: Promise<{ edicion: string; id: string }> };

/**
 * Ruta vieja de los conjuros de una clase (por id). La lista del Codex filtra por código de clase, así
 * que se busca el código y se redirige a `?clase=CODIGO`; si la clase no existe, a la lista sin filtro.
 */
export default async function SpellClassRedirect({ params }: Props) {
  const { edicion, id: raw } = await params;
  if (!editionBySlug(edicion)) notFound();
  const id = parseId(raw);
  const classes = id ? await serverGet<SpellClass[]>(`/api/magic/spell-classes?edition=${editionBySlug(edicion)!.code}`) : undefined;
  const code = Array.isArray(classes) ? classes.find((c) => c.id === id)?.code : undefined;
  const list = ROUTES.codex.list(edicion, "spells");
  permanentRedirect(code ? `${list}?clase=${encodeURIComponent(code)}` : list);
}
