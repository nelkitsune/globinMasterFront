import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { cache } from "react";
import { checkItemEdition } from "@/components/codex/codexItemPage";
import type { RuleResponse } from "@/types/rules";
import { ROUTES } from "@/lib/routes";
import { metaDescription, parseId, serverGet } from "@/lib/serverApi";
import type { CodexRule } from "@/types/codex";
import { RuleView } from "./RuleView";

type Props = { params: Promise<{ edicion: string; id: string }> };

/** Una sola petición por render, compartida entre la página y los metadatos. */
const loadRule = cache((id: number) => serverGet<RuleResponse>(`/api/rules/${id}`));
const loadCodex = cache((id: number) => serverGet<CodexRule>(`/api/codex/rules/${id}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const rule = id ? await loadRule(id) : undefined;
  return rule ? { title: rule.name, description: metaDescription(rule.description) } : {};
}

/** La regla se trae en el servidor para que el texto llegue en el HTML; la ficha es interactiva. */
export default async function RulePage({ params }: Props) {
  const { edicion, id: raw } = await params;
  const id = parseId(raw) ?? 0;
  const [rule, codex] = id ? await Promise.all([loadRule(id), loadCodex(id)]) : [undefined, undefined];
  checkItemEdition(edicion, "rules", id, codex?.edition ?? rule?.edition);
  // Las páginas de reglas de las habilidades se reemplazaron por su ficha de habilidad (V76).
  if (codex?.skillId) permanentRedirect(ROUTES.codex.item(edicion, "skills", codex.skillId));
  return <RuleView id={id} slug={edicion} initialRule={rule} initialCodex={codex} />;
}
