"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { listDesigns, listPersonalProfiles } from "@/api/craftingStandaloneApi";
import { Alert, Button, ButtonLink, TabPanel, Tabs } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import type { CraftOutcome, WizardDraft, WizardKind } from "@/types/craftingStandalone";
import type { CraftCategory } from "./CategoryStep";
import { CraftRules } from "./CraftRules";
import { CurseWizard } from "./CurseWizard";
import { CustomCrafting } from "./custom/CustomCrafting";
import { MagicWizard } from "./MagicWizard";
import { MundaneWizard } from "./MundaneWizard";
import { PoisonWizard } from "./PoisonWizard";
import { DesignList } from "./standalone/DesignList";
import { DesignView } from "./standalone/DesignView";
import { ProfileList } from "./standalone/ProfileList";
import { ResultActions } from "./standalone/ResultActions";
import type { DesignTarget } from "./standalone/SaveDesignDialog";

type Tab = "calc" | "designs" | "profiles" | "custom" | "rules";

/** La categoría del asistente que abre cada borrador. */
const CATEGORY_OF: Record<WizardKind, CraftCategory> = {
  mundane: "mundane",
  material: "material",
  magic: "magic",
  repair: "repair",
  poison: "poison",
};

/**
 * Herramienta de fabricación. Sin campaña calcula, y con sesión guarda diseños y perfiles propios (Etapa 7); todo
 * resultado se puede compartir con un enlace, imprimir o exportar. Con `campaignId` remite a la pestaña «Fabricación»
 * de la campaña, que guarda la fabricación (perfil, monedero, aprobación e inventario). «Personalizado» es el
 * fabricador con reglas propias del director (D-44), aparte de la herramienta oficial.
 */
export function CraftingTool({ campaignId }: { campaignId: number | null; embedded?: boolean }) {
  const t = useTranslations("crafting");
  const ts = useTranslations("crafting.standalone");
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<Tab>("calc");
  // Cada categoría tiene su asistente; todos empiezan por el mismo paso de categoría.
  const [category, setCategory] = useState<CraftCategory>("mundane");
  // Un diseño abierto en el asistente: su borrador y a qué diseño guarda los cambios.
  const [draft, setDraft] = useState<WizardDraft | null>(null);
  const [editing, setEditing] = useState<DesignTarget | null>(null);
  const [wizardKey, setWizardKey] = useState(0);
  const [openDesign, setOpenDesign] = useState<number | null>(null);
  const designs = useAsync(listDesigns, [user?.id], { enabled: Boolean(user) });
  const profiles = useAsync(listPersonalProfiles, [user?.id], { enabled: Boolean(user) });

  const chooseCategory = (c: CraftCategory) => {
    setCategory(c);
    setDraft(null);
    setEditing(null);
  };

  const editDesign = (d: WizardDraft, target: DesignTarget) => {
    setCategory(CATEGORY_OF[d.wizard]);
    setDraft(d);
    setEditing(target);
    setWizardKey((k) => k + 1);
    setTab("calc");
  };

  const stopEditing = () => {
    setDraft(null);
    setEditing(null);
    setWizardKey((k) => k + 1);
  };

  const actions = (o: CraftOutcome) => (
    <ResultActions
      outcome={o}
      name={editing?.name}
      note={editing?.note}
      editing={editing}
      onSaved={(d, note) => {
        setEditing({ id: d.id, version: d.version, name: d.name, note, profileId: d.profileId });
        designs.reload();
      }}
    />
  );
  // Las acciones sin campaña no van en la herramienta de una campaña (ahí se fabrica desde su pestaña).
  const resultActions = campaignId ? undefined : actions;

  const items: { id: Tab; label: string }[] = [{ id: "calc", label: t("tabs.calc") }];
  if (!campaignId) {
    items.push({ id: "designs", label: t("tabs.designs") }, { id: "profiles", label: t("tabs.profiles") },
      { id: "custom", label: t("tabs.custom") });
  }
  items.push({ id: "rules", label: t("tabs.rules") });

  const wizardProps = { initialDraft: draft, resultActions };
  const key = `${category}-${wizardKey}`;
  const loginNote = (
    <Alert tone="info" action={<ButtonLink size="sm" variant="secondary" href={ROUTES.login}>{ts("login")}</ButtonLink>}>
      {ts("loginHint")}
    </Alert>
  );

  return (
    <div>
      {campaignId ? (
        <Alert
          tone="info"
          className="mb-4"
          action={<ButtonLink size="sm" variant="secondary" href={ROUTES.campaign(campaignId, "fabricacion")}>{t("campaignOpen")}</ButtonLink>}
        >
          {t("campaignHint")}
        </Alert>
      ) : null}
      <Tabs label={t("tabsLabel")} value={tab} onChange={setTab} items={items} />
      <TabPanel id="calc" active={tab === "calc"}>
        {editing ? (
          <Alert tone="info" className="mb-4" action={<Button size="sm" variant="secondary" onClick={stopEditing}>{ts("stopEditing")}</Button>}>
            {ts("editing", { name: editing.name })}
          </Alert>
        ) : null}
        {category === "magic" || category === "repair" ? (
          // La clave reinicia el asistente al pasar de crear a reparar o al abrir otro diseño.
          <MagicWizard key={key} repair={category === "repair"} onCategory={chooseCategory} {...wizardProps} />
        ) : category === "poison" ? (
          <PoisonWizard key={key} onCategory={chooseCategory} {...wizardProps} />
        ) : category === "cursed" ? (
          <CurseWizard key={key} onCategory={chooseCategory} />
        ) : (
          // «Material especial» usa el asistente mundano con el material obligatorio.
          <MundaneWizard key={key} material={category === "material"} onCategory={chooseCategory} {...wizardProps} />
        )}
      </TabPanel>
      {!campaignId ? (
        <>
          <TabPanel id="designs" active={tab === "designs"}>
            {!user ? loginNote : openDesign !== null ? (
              <DesignView
                key={openDesign}
                id={openDesign}
                onBack={() => setOpenDesign(null)}
                onEdit={editDesign}
                onChanged={designs.reload}
                onOpen={setOpenDesign}
              />
            ) : (
              <DesignList designs={designs} onOpen={setOpenDesign} />
            )}
          </TabPanel>
          <TabPanel id="profiles" active={tab === "profiles"}>
            {!user ? loginNote : <ProfileList profiles={profiles} />}
          </TabPanel>
          {/* Fabricador personalizado: apartado aparte, con las reglas del director sobre las oficiales. */}
          <TabPanel id="custom" active={tab === "custom"}>
            {!user ? loginNote : tab === "custom" ? <CustomCrafting /> : null}
          </TabPanel>
        </>
      ) : null}
      <TabPanel id="rules" active={tab === "rules"}>
        <CraftRules />
      </TabPanel>
    </div>
  );
}
