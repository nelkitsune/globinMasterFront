"use client";

import { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/ProtectedRoute";
import { createRule, listMyRules, updateRule } from "@/api/rulesApi";
import { listMyHomebrewFeats } from "@/api/featsApi";
import { listMyHomebrewSpells } from "@/api/spellsApi";
import { listMyItems } from "@/api/itemsApi";
import { useAsync } from "@/hooks/useAsync";
import { PageHeader } from "@/components/ui";
import { ContentWorkspace } from "@/components/content/ContentWorkspace";
import { useMapped } from "@/components/content/sources";
import { useFeatTypeLabel } from "@/components/feats/featDisplay";
import { getSpellSchoolLabel } from "@/components/spells/spellDisplay";
import { ROUTES } from "@/lib/routes";
import { useCodexValueLabel } from "@/components/codex/typeDisplay";

function HomebrewContent() {
  const t = useTranslations("homebrewPage");
  const featTypeLabel = useFeatTypeLabel();
  const rules = useAsync(listMyRules, []);
  const feats = useAsync(listMyHomebrewFeats, []);
  const spells = useAsync(listMyHomebrewSpells, []);
  const items = useAsync(listMyItems, []);
  const v = useCodexValueLabel();
  const router = useRouter();
  const params = useSearchParams();
  const duplicate = Number(params.get("duplicarObjeto")) || null;
  // Una vez abierto el formulario, el parámetro se quita para que recargar no lo vuelva a abrir.
  const clearDuplicate = useCallback(() => router.replace(ROUTES.library.homebrew, { scroll: false }), [router]);

  const ruleItems = useMapped(rules, (r) => ({ id: r.id, name: r.name, detail: r.description, href: ROUTES.pf.rule(r.id) }));
  const featItems = useMapped(feats, (f) =>
    f.id ? { id: f.id, name: f.name, detail: f.tipo?.[0] ? featTypeLabel(f.tipo[0]) : f.description, href: ROUTES.pf.feat(f.id) } : null
  );
  const itemItems = useMapped(items, (i) => ({
    id: i.head.id,
    name: i.head.name,
    detail: [v("category", i.category), i.subtype?.name].filter(Boolean).join(" · "),
    href: ROUTES.library.homebrewItem(i.head.id),
  }));
  const spellItems = useMapped(spells, (s) =>
    s.id ? { id: s.id, name: s.name, detail: [getSpellSchoolLabel(s), s.summary].filter(Boolean).join(" · "), href: ROUTES.pf.spell(s.id) } : null
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
      />
      <ContentWorkspace
        official={false}
        rules={{ data: ruleItems }}
        feats={{ data: featItems }}
        spells={{ data: spellItems }}
        ruleById={(id) => rules.data?.find((r) => r.id === id)}
        saveRule={(req, id) => (id ? updateRule(id, req) : createRule(req))}
        items={{ data: itemItems }}
        initialTab={duplicate ? "objetos" : "reglas"}
        duplicateItem={duplicate}
        onDuplicateHandled={clearDuplicate}
      />
    </>
  );
}

export default function ReglasCaserasPage() {
  return (
    <ProtectedRoute>
      {/* useSearchParams (el "duplicar" que llega desde la ficha de un objeto) necesita un límite de Suspense. */}
      <Suspense>
        <HomebrewContent />
      </Suspense>
    </ProtectedRoute>
  );
}
