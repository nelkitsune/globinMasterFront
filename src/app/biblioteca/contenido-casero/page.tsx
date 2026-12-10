"use client";

import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/ProtectedRoute";
import { createRule, listMyRules, updateRule } from "@/api/rulesApi";
import { listMyHomebrewFeats } from "@/api/featsApi";
import { listMyHomebrewSpells } from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { PageHeader } from "@/components/ui";
import { ContentWorkspace } from "@/components/content/ContentWorkspace";
import { useMapped } from "@/components/content/sources";
import { useFeatTypeLabel } from "@/components/feats/featDisplay";
import { getSpellSchoolLabel } from "@/components/spells/spellDisplay";
import { ROUTES } from "@/lib/routes";

function HomebrewContent() {
  const t = useTranslations("homebrewPage");
  const featTypeLabel = useFeatTypeLabel();
  const rules = useAsync(listMyRules, []);
  const feats = useAsync(listMyHomebrewFeats, []);
  const spells = useAsync(listMyHomebrewSpells, []);

  const ruleItems = useMapped(rules, (r) => ({ id: r.id, name: r.name, detail: r.description, href: ROUTES.pf.rule(r.id) }));
  const featItems = useMapped(feats, (f) =>
    f.id ? { id: f.id, name: f.name, detail: f.tipo?.[0] ? featTypeLabel(f.tipo[0]) : f.description, href: ROUTES.pf.feat(f.id) } : null
  );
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
      />
    </>
  );
}

export default function ReglasCaserasPage() {
  return (
    <ProtectedRoute>
      <HomebrewContent />
    </ProtectedRoute>
  );
}
