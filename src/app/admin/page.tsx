"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AdminGuard } from "@/components/AdminGuard";
import { createOfficialRule, listRules, updateRule } from "@/api/rulesApi";
import { FEATS_PAGE_SIZE, getFeats } from "@/api/featsApi";
import { getSpells } from "@/api/spellsApi";
import { useAsync, useDebouncedValue } from "@/hooks/useAsync";
import { PageHeader } from "@/components/ui";
import { ContentWorkspace } from "@/components/content/ContentWorkspace";
import { useMapped } from "@/components/content/sources";
import { useFeatTypeLabel } from "@/components/feats/featDisplay";
import { getSpellSchoolLabel } from "@/components/spells/spellDisplay";
import { ROUTES } from "@/lib/routes";

function AdminContent() {
  const t = useTranslations("adminPage");
  const featTypeLabel = useFeatTypeLabel();
  const rules = useAsync(() => listRules(), []);
  const spells = useAsync(() => getSpells(true), []);

  // Las dotes oficiales son muchas: se buscan y paginan en el servidor.
  const [featQuery, setFeatQuery] = useState("");
  const q = useDebouncedValue(featQuery.trim(), 300);
  const [featPage, setFeatPage] = useState(0);
  useEffect(() => setFeatPage(0), [q]);
  const featPageResult = useAsync(() => getFeats(featPage, FEATS_PAGE_SIZE, undefined, q), [featPage, q]);
  const featList = { ...featPageResult, data: featPageResult.data?.content, setData: () => undefined };

  const ruleItems = useMapped(rules, (r) => ({ id: r.id, name: r.name, detail: [r.books, r.pages].filter(Boolean).join(", ") || r.description, href: ROUTES.pf.rule(r.id) }));
  const featItems = useMapped(featList, (f) =>
    f.id ? { id: f.id, name: f.name, detail: f.tipo?.[0] ? featTypeLabel(f.tipo[0]) : f.source, href: ROUTES.pf.feat(f.id) } : null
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
        official
        rules={{ data: ruleItems }}
        feats={{
          data: featItems,
          count: featPageResult.data?.totalElements,
          search: { value: featQuery, onChange: setFeatQuery },
          pagination: { page: featPage, totalPages: featPageResult.data?.totalPages ?? 0, onChange: setFeatPage },
        }}
        spells={{ data: spellItems }}
        ruleById={(id) => rules.data?.find((r) => r.id === id)}
        saveRule={(req, id) => (id ? updateRule(id, req) : createOfficialRule(req))}
      />
    </>
  );
}

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminContent />
    </AdminGuard>
  );
}
