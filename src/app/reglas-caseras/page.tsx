"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import { createRule, listMyRules, updateRule } from "@/api/rulesApi";
import { listMyHomebrewFeats } from "@/api/featsApi";
import { listMyHomebrewSpells } from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { PageHeader } from "@/components/ui";
import { ContentWorkspace } from "@/components/content/ContentWorkspace";
import { useMapped } from "@/components/content/sources";
import { featTypeLabel } from "@/components/feats/featDisplay";
import { getSpellSchoolLabel } from "@/components/spells/spellDisplay";

function HomebrewContent() {
  const rules = useAsync(listMyRules, []);
  const feats = useAsync(listMyHomebrewFeats, []);
  const spells = useAsync(listMyHomebrewSpells, []);

  const ruleItems = useMapped(rules, (r) => ({ id: r.id, name: r.name, detail: r.description, href: `/reglas/${r.id}` }));
  const featItems = useMapped(feats, (f) =>
    f.id ? { id: f.id, name: f.name, detail: f.tipo?.[0] ? featTypeLabel(f.tipo[0]) : f.descripcion, href: `/dotes/${f.id}` } : null
  );
  const spellItems = useMapped(spells, (s) =>
    s.id ? { id: s.id, name: s.name, detail: [getSpellSchoolLabel(s), s.summary].filter(Boolean).join(" · "), href: `/conjuros/${s.id}` } : null
  );

  return (
    <>
      <PageHeader
        title="Contenido casero"
        description="Reglas, dotes y conjuros propios de tu mesa. Para que tus jugadores los vean, habilitalos desde cada campaña."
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
