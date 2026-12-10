"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { CampaignCharacterResponse, CharacterResponse } from "@/types/characters";
import type { Combatiente } from "@/store/useIniciativaStore";
import { Button, Modal } from "@/components/ui";
import { cn } from "@/lib/cn";

type Draft = { characterId: number; name: string; isNpc: boolean; selected: boolean; hp: string; initiative: string };

type Props = {
  open: boolean;
  onClose: () => void;
  items: CampaignCharacterResponse[];
  details: Record<number, CharacterResponse>;
  onConfirm: (participantes: Combatiente[]) => void;
};

/** Elegir qué personajes de la campaña entran al combate, con PG e iniciativa ajustables. */
export function EncounterModal({ open, onClose, items, details, onConfirm }: Props) {
  const t = useTranslations("encounter");
  const tc = useTranslations("common");
  const [drafts, setDrafts] = useState<Draft[]>([]);

  useEffect(() => {
    if (!open) return;
    setDrafts(
      items.map((item) => {
        const d = details[item.characterId];
        return {
          characterId: item.characterId,
          name: item.characterName,
          isNpc: item.isNpc,
          selected: !item.isNpc,
          hp: d ? String(d.maxHp) : "",
          initiative: d ? String(d.baseInitiative) : "0",
        };
      })
    );
  }, [open, items, details]);

  const update = (id: number, patch: Partial<Draft>) =>
    setDrafts((prev) => prev.map((d) => (d.characterId === id ? { ...d, ...patch } : d)));

  const selected = drafts.filter((d) => d.selected);

  const confirm = () => {
    onConfirm(
      selected.map((d) => {
        const hp = Number.parseInt(d.hp, 10);
        const ini = Number.parseInt(d.initiative, 10);
        return {
          id: d.characterId,
          characterId: d.characterId,
          nombre: d.name,
          hp: Number.isFinite(hp) ? hp : 0,
          hpMax: Number.isFinite(hp) ? hp : 0,
          iniciativa: Number.isFinite(ini) ? ini : 0,
          tipo: d.isNpc ? "npc-aliado" : "pj",
          estados: [],
        };
      })
    );
  };

  const smallInput =
    "tabular h-9 w-full rounded-[var(--radius-control)] border border-line-strong bg-vellum px-2 text-center focus:border-moss-500 focus:outline-none focus:ring-2 focus:ring-moss-200";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{tc("cancel")}</Button>
          <Button icon="swords" onClick={confirm} disabled={selected.length === 0}>
            {t("go", { count: selected.length })}
          </Button>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {drafts.map((d) => (
          <li
            key={d.characterId}
            className={cn(
              "grid grid-cols-[1fr_5rem_5rem] items-center gap-3 rounded-[var(--radius-control)] border px-3 py-2",
              d.selected ? "border-moss-300 bg-moss-50" : "border-line bg-paper"
            )}
          >
            <label className="flex min-w-0 cursor-pointer items-center gap-2.5">
              <input type="checkbox" className="h-4.5 w-4.5 accent-moss-600" checked={d.selected} onChange={() => update(d.characterId, { selected: !d.selected })} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{d.name}</span>
                <span className="text-sm text-ink-faint">{d.isNpc ? t("npc") : t("pc")}</span>
              </span>
            </label>
            <label className="text-center text-xs text-ink-faint">
              {t("hpAbbr")}
              <input type="number" inputMode="numeric" className={smallInput} value={d.hp} onChange={(e) => update(d.characterId, { hp: e.target.value })} aria-label={t("hpOf", { name: d.name })} />
            </label>
            <label className="text-center text-xs text-ink-faint">
              {t("initAbbr")}
              <input type="number" inputMode="numeric" className={smallInput} value={d.initiative} onChange={(e) => update(d.characterId, { initiative: e.target.value })} aria-label={t("initOf", { name: d.name })} />
            </label>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
