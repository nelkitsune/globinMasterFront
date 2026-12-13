"use client";

import { useCallback, useRef, useState, type ChangeEvent } from "react";
import { useTranslations } from "next-intl";
import { getCharacterSheet, setCharacterVisibility } from "@/api/characterSheetApi";
import { getCampaignMembers } from "@/api/campaignsApi";
import { ACCEPTED_IMAGE_TYPES, uploadCharacterImage } from "@/api/imageUpload";
import type { CharacterResponse, CharacterSheet } from "@/types/characters";
import { useAsync } from "@/hooks/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import { BackLink, Badge, Button, ButtonLink, Card, DataItem, EmptyState, ErrorState, Skeleton, TabPanel, Tabs, UploadProgress, toast, type TabItem } from "@/components/ui";
import { CharacterFormModal } from "@/components/campaigns/CharacterFormModal";
import { CharacterAvatar, characterSummary } from "./CharacterAvatar";
import { AttributesPanel } from "./AttributesPanel";
import { NotesPanel } from "./NotesPanel";

type TabId = "ficha" | "atributos" | "notas";

const toCharacter = (s: CharacterSheet): CharacterResponse => ({
  id: s.id,
  userId: s.userId,
  name: s.name,
  maxHp: s.maxHp,
  baseInitiative: s.baseInitiative,
  isNpc: s.isNpc,
  imageUrl: s.imageUrl,
  description: s.description,
  race: s.race,
  characterClass: s.characterClass,
  level: s.level,
  affiliation: s.affiliation,
  location: s.location,
  extraInfo: s.extraInfo,
});

/** Ficha de un personaje vista desde una campaña: datos, atributos y notas. */
export function CharacterSheetView({ campaignId, characterId }: { campaignId: number; characterId: number }) {
  const t = useTranslations("characterSheet");
  const tch = useTranslations("characters");
  const userId = useAuthStore((s) => s.user?.id);
  const sheet = useAsync(() => getCharacterSheet(campaignId, characterId), [campaignId, characterId]);
  const s = sheet.data;
  const members = useAsync(() => getCampaignMembers(campaignId), [campaignId], { enabled: Boolean(s?.viewerIsDm && s.canEdit) });
  const [tab, setTab] = useState<TabId>("ficha");
  const [formOpen, setFormOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [toggling, setToggling] = useState(false);
  const [noteCount, setNoteCount] = useState<number | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement>(null);
  const onCount = useCallback((n: number) => setNoteCount(n), []);
  const back = ROUTES.campaign(campaignId, "personajes");

  if (sheet.loading && !s) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-36" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (sheet.status === 404 || sheet.status === 403) {
    return (
      <EmptyState
        icon="users"
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={<ButtonLink href={back}>{t("backToCampaign")}</ButtonLink>}
        className="my-12"
      />
    );
  }
  if (sheet.error || !s) return <ErrorState message={sheet.error ?? t("loadError")} onRetry={sheet.reload} />;

  const summary = characterSummary(s, (n) => tch("level", { level: n }));

  const onPickImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const { imageUrl } = await uploadCharacterImage(s.id, file, { onProgress: setProgress });
      sheet.setData((prev) => ({ ...(prev as CharacterSheet), imageUrl }));
      toast.success(t("imageUpdated"));
    } catch (err) {
      toast.error(getErrorMessage(err, t("imageError")));
    } finally {
      setUploading(false);
      setProgress(null);
    }
  };

  const toggleVisibility = async () => {
    setToggling(true);
    try {
      await setCharacterVisibility(campaignId, s.id, !s.visibleToPlayers);
      sheet.setData((prev) => ({ ...(prev as CharacterSheet), visibleToPlayers: !s.visibleToPlayers }));
      toast.success(s.visibleToPlayers ? t("nowHidden") : t("nowVisible"));
    } catch (err) {
      toast.error(getErrorMessage(err, t("visibilityError")));
    } finally {
      setToggling(false);
    }
  };

  const tabs: TabItem<TabId>[] = [
    { id: "ficha", label: t("tabs.sheet") },
    { id: "atributos", label: t("tabs.attributes"), count: s.attributes.length },
    { id: "notas", label: t("tabs.notes"), count: noteCount },
  ];

  const empty = <span className="text-ink-faint">{t("noData")}</span>;

  return (
    <div>
      <BackLink href={back} label={t("backToCampaign")} />
      <Card className="mb-6 p-5 sm:p-7">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <CharacterAvatar name={s.name} imageUrl={s.imageUrl} size={96} />
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge tone={s.isNpc ? "brass" : "moss"}>{s.isNpc ? tch("npc") : tch("pc")}</Badge>
              {s.playerUsername ? <Badge>{tch("player", { name: s.playerUsername })}</Badge> : null}
              {s.userId != null && s.userId === userId ? <Badge tone="moss">{tch("yours")}</Badge> : null}
              {s.viewerIsDm && s.isNpc ? <Badge tone={s.visibleToPlayers ? "moss" : "blood"}>{s.visibleToPlayers ? t("visible") : tch("hidden")}</Badge> : null}
              {s.readOnly ? <Badge>{t("archived")}</Badge> : null}
            </div>
            <h1 className="text-3xl font-bold break-words sm:text-4xl">{s.name}</h1>
            {summary ? <p className="mt-1 text-lg italic text-ink-soft">{summary}</p> : null}
          </div>
          {s.canEdit || (s.viewerIsDm && s.isNpc && !s.readOnly) ? (
            <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
              {s.canEdit ? <Button icon="edit" onClick={() => setFormOpen(true)}>{t("edit")}</Button> : null}
              {s.canEdit ? (
                <>
                  <Button variant="secondary" icon="image" loading={uploading} onClick={() => fileRef.current?.click()}>
                    {s.imageUrl ? t("changeImage") : t("addImage")}
                  </Button>
                  <input ref={fileRef} type="file" accept={ACCEPTED_IMAGE_TYPES} className="sr-only" tabIndex={-1} aria-label={t("imageInput")} onChange={onPickImage} />
                  <UploadProgress value={progress} className="sm:w-48" />
                </>
              ) : null}
              {s.viewerIsDm && s.isNpc && !s.readOnly ? (
                <Button variant="secondary" icon={s.visibleToPlayers ? "eyeOff" : "eye"} loading={toggling} onClick={toggleVisibility}>
                  {s.visibleToPlayers ? t("hide") : t("show")}
                </Button>
              ) : null}
            </div>
          ) : null}
        </header>
      </Card>

      <Tabs items={tabs} value={tab} onChange={setTab} label={t("sections")} />

      <TabPanel id="ficha" active={tab === "ficha"}>
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="flex flex-col gap-6">
            <section aria-labelledby="ficha-descripcion">
              <h2 id="ficha-descripcion" className="mb-2 text-xl font-semibold">{t("description")}</h2>
              {s.description ? <p className="whitespace-pre-line break-words text-ink-soft">{s.description}</p> : empty}
            </section>
            <section aria-labelledby="ficha-extra">
              <h2 id="ficha-extra" className="mb-2 text-xl font-semibold">{t("extraInfo")}</h2>
              {s.extraInfo ? <p className="whitespace-pre-line break-words text-ink-soft">{s.extraInfo}</p> : empty}
            </section>
          </div>
          <Card className="p-5">
            <dl className="grid grid-cols-2 gap-4">
              <DataItem label={t("race")}>{s.race ?? empty}</DataItem>
              <DataItem label={t("characterClass")}>{s.characterClass ?? empty}</DataItem>
              <DataItem label={t("level")}>{s.level ?? empty}</DataItem>
              <DataItem label={t("maxHp")}><span className="tabular">{s.maxHp}</span></DataItem>
              <DataItem label={t("initiative")}><span className="tabular">{s.baseInitiative >= 0 ? `+${s.baseInitiative}` : s.baseInitiative}</span></DataItem>
              <DataItem label={t("affiliation")}>{s.affiliation ?? empty}</DataItem>
              <DataItem label={t("location")} className="col-span-2">{s.location ?? empty}</DataItem>
            </dl>
          </Card>
        </div>
      </TabPanel>

      <TabPanel id="atributos" active={tab === "atributos"}>
        <AttributesPanel
          campaignId={campaignId}
          characterId={s.id}
          attributes={s.attributes}
          canEdit={s.canEdit}
          viewerIsDm={s.viewerIsDm}
          readOnly={s.readOnly}
          onChange={(attributes) => sheet.setData((prev) => ({ ...(prev as CharacterSheet), attributes }))}
        />
      </TabPanel>

      <TabPanel id="notas" active={tab === "notas"}>
        <NotesPanel
          campaignId={campaignId}
          characterId={s.id}
          viewerIsDm={s.viewerIsDm}
          characterHasPlayer={s.userId != null}
          readOnly={s.readOnly}
          onCount={onCount}
        />
      </TabPanel>

      {s.canEdit ? (
        <CharacterFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          campaignId={campaignId}
          members={members.data ?? []}
          character={toCharacter(s)}
          canAssign={s.viewerIsDm}
          selfUserId={userId}
          onSaved={() => {
            toast.success(tch("updated"));
            sheet.reload();
          }}
        />
      ) : null}
    </div>
  );
}
