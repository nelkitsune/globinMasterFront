"use client";

import { useFormatter, useTranslations } from "next-intl";
import { listCraftingRules } from "@/api/craftingApi";
import { useAsync } from "@/hooks/useAsync";
import type { CraftUsedRule } from "@/types/crafting";

/**
 * Datos que solo aparecen en el papel (`data-print-only`, ver globals.css): nombre, fecha, edición, las reglas usadas
 * con su libro y página, y el aviso de la Community Use Policy de Paizo. El libro y la página salen del catálogo público
 * de reglas, porque el resultado solo trae el código de cada una.
 */
export function PrintSheet({ name, rules }: { name: string | null; rules: CraftUsedRule[] }) {
  const t = useTranslations("crafting.standalone.print");
  const format = useFormatter();
  const catalog = useAsync(() => listCraftingRules("PF1E"), [], { enabled: rules.length > 0 });
  const byCode = new Map((catalog.data ?? []).map((r) => [r.code, r]));
  return (
    <div data-print-only="" className="mb-6 border-b border-line pb-4 text-sm">
      <p className="font-display text-xl font-bold">{name || t("untitled")}</p>
      <p>{t("printed", { date: format.dateTime(new Date(), { dateStyle: "long" }) })} · {t("edition")}</p>
      {rules.length ? (
        <>
          <p className="mt-2 font-semibold">{t("rules")}</p>
          <ul className="list-disc pl-5">
            {rules.map((r) => {
              const full = byCode.get(r.code);
              const src = full?.sources.map((s) => (s.pages ? t("source", { book: s.bookTitle, pages: s.pages }) : s.bookTitle)).join("; ");
              return (
                <li key={r.code}>
                  {r.code} v{r.version}{r.name ? ` — ${r.name}` : ""}{src ? ` (${src})` : ""}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
      {/* Aviso de la Community Use Policy de Paizo, textual y en inglés, como en el pie: no lo traduzcas. */}
      <p lang="en" className="mt-3 text-xs">
        Goblin Master uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo&apos;s Community Use
        Policy (paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access
        this content. Goblin Master is not published, endorsed, or specifically approved by Paizo. For more
        information about Paizo Inc. and Paizo products, visit paizo.com.
      </p>
    </div>
  );
}
