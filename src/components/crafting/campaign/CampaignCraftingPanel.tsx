"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { getCraftingSettings, listCrafterProfiles, listProjects } from "@/api/craftingCampaignApi";
import { Alert, ErrorState, Field, Select, Skeleton, TabPanel, Tabs } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { isFinished } from "@/lib/crafting/campaign";
import type { CrafterProfile } from "@/types/craftingCampaign";
import { CraftingSettingsView } from "./CraftingSettingsView";
import { InventoryList } from "./InventoryList";
import { NewProject } from "./NewProject";
import { ProfileEditor } from "./ProfileEditor";
import { ProjectDetailView } from "./ProjectDetailView";
import { ProjectList } from "./ProjectList";

type Sub = "nueva" | "curso" | "historial" | "perfiles" | "inventario" | "fuentes";

/**
 * Pestaña «Fabricación» de una campaña (Etapa 6): nueva fabricación, en curso (con lo que espera aprobación),
 * historial, perfiles del fabricante, inventario y fuentes y reglas.
 */
export function CampaignCraftingPanel({ campaignId, active }: { campaignId: number; active: boolean }) {
  const t = useTranslations("crafting.campaign");
  const settings = useAsync(() => getCraftingSettings(campaignId), [campaignId]);
  const profiles = useAsync(() => listCrafterProfiles(campaignId), [campaignId]);
  const projects = useAsync(() => listProjects(campaignId), [campaignId]);
  const [sub, setSub] = useState<Sub>("curso");
  const [open, setOpen] = useState<number | null>(null);
  const [profileId, setProfileId] = useState<number | null>(null);
  const [inventoryKey, setInventoryKey] = useState(0);

  if (settings.loading || profiles.loading) return <Skeleton className="h-64" />;
  if (settings.error || !settings.data) return <ErrorState message={settings.error ?? ""} onRetry={settings.reload} />;
  if (profiles.error) return <ErrorState message={profiles.error} onRetry={profiles.reload} />;
  const s = settings.data;
  const dm = s.dm;
  const all = projects.data ?? [];
  const running = all.filter((p) => !isFinished(p.status));
  const done = all.filter((p) => isFinished(p.status));
  const pending = running.filter((p) => p.status === "PENDING_APPROVAL").length;
  const people = profiles.data ?? [];
  const selected: CrafterProfile | null = people.find((p) => p.characterId === profileId) ?? people[0] ?? null;

  const changed = () => {
    projects.reload();
    setInventoryKey((k) => k + 1);
  };
  const openProject = (id: number) => setOpen(id);

  const detail = open !== null ? (
    <ProjectDetailView
      campaignId={campaignId}
      projectId={open}
      settings={s}
      onChanged={changed}
      onBack={() => setOpen(null)}
    />
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      {!active ? <Alert tone="info">{t("archived")}</Alert> : null}
      <Tabs
        label={t("sections")}
        value={sub}
        onChange={(v) => {
          setSub(v);
          setOpen(null);
        }}
        items={[
          ...(active ? [{ id: "nueva" as const, label: t("tabs.new") }] : []),
          { id: "curso" as const, label: t("tabs.running"), count: dm && pending ? pending : running.length || undefined },
          { id: "historial" as const, label: t("tabs.history") },
          { id: "perfiles" as const, label: t("tabs.profiles") },
          { id: "inventario" as const, label: t("tabs.inventory") },
          { id: "fuentes" as const, label: t("tabs.sources") },
        ]}
      />
      {active ? (
        <TabPanel id="nueva" active={sub === "nueva"}>
          {sub === "nueva" ? (
            <NewProject
              campaignId={campaignId}
              profiles={people}
              dm={dm}
              onCreated={(d) => {
                projects.reload();
                setSub("curso");
                setOpen(d.project.id);
              }}
            />
          ) : null}
        </TabPanel>
      ) : null}
      <TabPanel id="curso" active={sub === "curso"}>
        {detail ?? (
          <>
            {dm && pending ? <Alert tone="warning" className="mb-3">{t("pendingApproval", { count: pending })}</Alert> : null}
            <ProjectList projects={running} empty={t("emptyRunning")} onOpen={openProject} />
          </>
        )}
      </TabPanel>
      <TabPanel id="historial" active={sub === "historial"}>
        {detail ?? <ProjectList projects={done} empty={t("emptyHistory")} onOpen={openProject} />}
      </TabPanel>
      <TabPanel id="perfiles" active={sub === "perfiles"}>
        {selected ? (
          <div className="flex flex-col gap-4">
            {people.length > 1 ? (
              <Field label={t("profile.character")}>
                {(f) => (
                  <Select id={f.id} value={selected.characterId} onChange={(e) => setProfileId(Number(e.target.value))}>
                    {people.map((p) => <option key={p.characterId} value={p.characterId}>{p.characterName}</option>)}
                  </Select>
                )}
              </Field>
            ) : null}
            <ProfileEditor
              campaignId={campaignId}
              profile={selected}
              dm={dm}
              canEdit={active && (dm || selected.mine)}
              onSaved={(p) => profiles.setData(people.map((x) => (x.characterId === p.characterId ? p : x)))}
            />
          </div>
        ) : (
          <Alert tone="info">{t("new.noCharacters")}</Alert>
        )}
      </TabPanel>
      <TabPanel id="inventario" active={sub === "inventario"}>
        {sub === "inventario" ? <InventoryList campaignId={campaignId} dm={dm && active} reloadKey={inventoryKey} /> : null}
      </TabPanel>
      <TabPanel id="fuentes" active={sub === "fuentes"}>
        {sub === "fuentes" ? (
          <CraftingSettingsView campaignId={campaignId} settings={s} canEdit={dm && active} onSaved={settings.setData} />
        ) : null}
      </TabPanel>
    </div>
  );
}
