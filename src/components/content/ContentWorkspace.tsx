"use client";

import { useState } from "react";
import { getSpellById, deleteSpell, type Spell } from "@/api/spellsApi";
import { deleteFeat } from "@/api/featsApi";
import { deleteRule } from "@/api/rulesApi";
import type { RuleCreateRequest, RuleResponse } from "@/types/rules";
import type { UseAsyncResult } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { TabPanel, Tabs, toast, type TabItem } from "@/components/ui";
import { SpellFormModal } from "@/components/spells/SpellFormModal";
import { FeatFormModal } from "@/components/feats/FeatFormModal";
import { RuleFormModal } from "@/components/rules/RuleFormModal";
import { ContentManager, type ContentItem } from "./ContentManager";

type Kind = "reglas" | "dotes" | "conjuros";

export type ContentSource = {
  data: UseAsyncResult<ContentItem[]>;
  search?: { value: string; onChange: (v: string) => void };
  pagination?: { page: number; totalPages: number; onChange: (p: number) => void };
  count?: number;
};

type Props = {
  /** true en administración: lo creado queda como contenido oficial. */
  official: boolean;
  rules: ContentSource;
  feats: ContentSource;
  spells: ContentSource;
  /** Lista de reglas completas, para editar sin otra petición. */
  ruleById: (id: number) => RuleResponse | undefined;
  saveRule: (req: RuleCreateRequest, id?: number) => Promise<RuleResponse>;
};

/** Pestañas de reglas, dotes y conjuros con sus formularios. Lo usan contenido casero y administración. */
export function ContentWorkspace({ official, rules, feats, spells, ruleById, saveRule }: Props) {
  const [tab, setTab] = useState<Kind>("reglas");
  const [ruleModal, setRuleModal] = useState<{ open: boolean; rule: RuleResponse | null }>({ open: false, rule: null });
  const [featModal, setFeatModal] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [spellModal, setSpellModal] = useState<{ open: boolean; spell: Spell | null }>({ open: false, spell: null });

  const scope = official
    ? "Se publica como contenido oficial: lo ve cualquier visitante."
    : "Es contenido casero: solo lo ves vos y los jugadores de las campañas donde lo habilites.";

  const tabs: TabItem<Kind>[] = [
    { id: "reglas", label: "Reglas", count: rules.count ?? rules.data.data?.length },
    { id: "dotes", label: "Dotes", count: feats.count ?? feats.data.data?.length },
    { id: "conjuros", label: "Conjuros", count: spells.count ?? spells.data.data?.length },
  ];

  const openSpell = async (item?: ContentItem) => {
    if (!item) return setSpellModal({ open: true, spell: null });
    try {
      setSpellModal({ open: true, spell: await getSpellById(item.id) });
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo abrir el conjuro."));
    }
  };

  return (
    <>
      <Tabs items={tabs} value={tab} onChange={setTab} label="Tipo de contenido" />
      <TabPanel id="reglas" active={tab === "reglas"}>
        <ContentManager
          noun={{ singular: "regla", plural: "reglas", article: "la" }}
          icon="book"
          items={rules.data.data}
          loading={rules.data.loading}
          error={rules.data.error}
          onRetry={rules.data.reload}
          search={rules.search}
          pagination={rules.pagination}
          onCreate={() => setRuleModal({ open: true, rule: null })}
          onEdit={(i) => setRuleModal({ open: true, rule: ruleById(i.id) ?? null })}
          onDelete={async (i) => {
            await deleteRule(i.id);
            rules.data.reload();
          }}
          emptyDescription={official ? "Cargá las reglas del reglamento para que cualquiera pueda consultarlas." : "Escribí las reglas propias de tu mesa y habilitalas en tus campañas."}
        />
      </TabPanel>
      <TabPanel id="dotes" active={tab === "dotes"}>
        <ContentManager
          noun={{ singular: "dote", plural: "dotes", article: "la" }}
          icon="shield"
          items={feats.data.data}
          loading={feats.data.loading}
          error={feats.data.error}
          onRetry={feats.data.reload}
          search={feats.search}
          pagination={feats.pagination}
          onCreate={() => setFeatModal({ open: true, id: null })}
          onEdit={(i) => setFeatModal({ open: true, id: i.id })}
          onDelete={async (i) => {
            await deleteFeat(i.id);
            feats.data.reload();
          }}
          emptyDescription={official ? "Cargá las dotes oficiales con sus prerrequisitos." : "Creá dotes propias con sus prerrequisitos."}
        />
      </TabPanel>
      <TabPanel id="conjuros" active={tab === "conjuros"}>
        <ContentManager
          noun={{ singular: "conjuro", plural: "conjuros", article: "el" }}
          icon="sparkles"
          items={spells.data.data}
          loading={spells.data.loading}
          error={spells.data.error}
          onRetry={spells.data.reload}
          search={spells.search}
          pagination={spells.pagination}
          onCreate={() => openSpell()}
          onEdit={(i) => openSpell(i)}
          onDelete={async (i) => {
            await deleteSpell(i.id);
            spells.data.reload();
          }}
          emptyDescription={official ? "Cargá los conjuros oficiales con sus clases y niveles." : "Creá conjuros propios e indicá qué clases los lanzan."}
        />
      </TabPanel>

      <RuleFormModal
        open={ruleModal.open}
        rule={ruleModal.rule}
        scopeNote={scope}
        save={saveRule}
        onClose={() => setRuleModal({ open: false, rule: null })}
        onSaved={(r) => {
          toast.success(ruleModal.rule ? "Regla actualizada." : `Se creó «${r.name}».`);
          rules.data.reload();
        }}
      />
      <FeatFormModal
        open={featModal.open}
        featId={featModal.id}
        official={official}
        scopeNote={scope}
        onClose={() => setFeatModal({ open: false, id: null })}
        onSaved={(f) => {
          toast.success(featModal.id ? "Dote actualizada." : `Se creó «${f.name}».`);
          feats.data.reload();
        }}
      />
      <SpellFormModal
        open={spellModal.open}
        spell={spellModal.spell}
        scopeNote={scope}
        onClose={() => setSpellModal({ open: false, spell: null })}
        onSaved={(s) => {
          toast.success(spellModal.spell ? "Conjuro actualizado." : `Se creó «${s.name}».`);
          spells.data.reload();
        }}
      />
    </>
  );
}
