import type { Metadata } from "next";
import { cache } from "react";
import type { Spell, SpellClass } from "@/api/spellsApi";
import { checkItemEdition } from "@/components/codex/codexItemPage";
import { metaDescription, parseId, serverGet } from "@/lib/serverApi";
import type { CodexSpell } from "@/types/codex";
import { SpellView } from "./SpellView";

type Props = { params: Promise<{ edicion: string; id: string }> };

/** Una sola petición por render, compartida entre la página y los metadatos. */
const loadSpell = cache((id: number) => serverGet<Spell>(`/api/magic/spells/${id}`));
const loadCodex = cache((id: number) => serverGet<CodexSpell>(`/api/codex/spells/${id}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const spell = id ? await loadSpell(id) : undefined;
  return spell ? { title: spell.name, description: metaDescription(spell.summary || spell.description) } : {};
}

/** El conjuro se trae en el servidor para que el texto llegue en el HTML; la ficha es interactiva. */
export default async function SpellPage({ params }: Props) {
  const { edicion, id: raw } = await params;
  const id = parseId(raw) ?? 0;
  const [spell, codex, classes] = id
    ? await Promise.all([loadSpell(id), loadCodex(id), serverGet<SpellClass[]>("/api/magic/spell-classes")])
    : [undefined, undefined, undefined];
  checkItemEdition(edicion, "spells", id, codex?.edition ?? spell?.edition);
  return (
    <SpellView
      id={id}
      slug={edicion}
      initialSpell={spell}
      initialCodex={codex}
      initialClasses={Array.isArray(classes) ? classes : undefined}
    />
  );
}
