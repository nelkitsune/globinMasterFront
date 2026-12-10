import type { Metadata } from "next";
import { cache } from "react";
import type { RuleResponse } from "@/types/rules";
import { metaDescription, parseId, serverGet } from "@/lib/serverApi";
import { RuleView } from "./RuleView";

type Props = { params: Promise<{ id: string }> };

/** Una sola petición por render, compartida entre la página y los metadatos. */
const loadRule = cache((id: number) => serverGet<RuleResponse>(`/api/rules/${id}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const rule = id ? await loadRule(id) : undefined;
  return rule ? { title: rule.name, description: metaDescription(rule.description) } : {};
}

/** La regla se trae en el servidor para que el texto llegue en el HTML; la ficha es interactiva. */
export default async function RulePage({ params }: Props) {
  const id = parseId((await params).id) ?? 0;
  const rule = id ? await loadRule(id) : undefined;
  return <RuleView id={id} initialRule={rule} />;
}
