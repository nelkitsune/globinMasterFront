import type { Metadata } from "next";
import { cache } from "react";
import type { Spell, SpellClass } from "@/api/spellsApi";
import { metaDescription, parseId, serverGet } from "@/lib/serverApi";
import { SpellView } from "./SpellView";

type Props = { params: Promise<{ id: string }> };

/** Una sola petición por render, compartida entre la página y los metadatos. */
const loadSpell = cache((id: number) => serverGet<Spell>(`/api/magic/spells/${id}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const spell = id ? await loadSpell(id) : undefined;
  return spell ? { title: spell.name, description: metaDescription(spell.summary || spell.description) } : {};
}

/** El conjuro se trae en el servidor para que el texto llegue en el HTML; la ficha es interactiva. */
export default async function SpellPage({ params }: Props) {
  const id = parseId((await params).id) ?? 0;
  const [spell, classes] = id
    ? await Promise.all([loadSpell(id), serverGet<SpellClass[]>("/api/magic/spell-classes")])
    : [undefined, undefined];
  return <SpellView id={id} initialSpell={spell} initialClasses={Array.isArray(classes) ? classes : undefined} />;
}
