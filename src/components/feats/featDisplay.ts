import { useCallback } from "react";
import { useTranslations } from "next-intl";
import type { FeatType, PrereqUI } from "@/api/featsApi";

export const FEAT_TYPES: FeatType[] = [
  "GENERAL",
  "COMBATE",
  "METAMAGICAS",
  "CREACION_DE_OBJETOS",
  "CRITICO",
  "COOPERATIVAS",
  "ESTILO",
  "AGALLAS",
  "ARTISTICAS",
  "RACIAL",
];

/** Nombre traducido de un tipo de dote (messages: featTypes.<TIPO>). */
export function useFeatTypeLabel() {
  const t = useTranslations("featTypes");
  return useCallback((tipo: string) => (t.has(tipo) ? t(tipo) : tipo), [t]);
}

/** Texto legible de un prerrequisito ("Fue 13", "Ataque base +1", "Soltura con un arma"). */
export function usePrereqLabel() {
  const t = useTranslations("prereqs");
  return useCallback(
    (p: PrereqUI): string => {
      const tipo = String(p.tipo ?? "").toUpperCase();
      const value = p.valor ?? "";
      switch (tipo) {
        case "ABILITY_SCORE": {
          const code = String(p.atributo ?? "").toUpperCase();
          const ability = t.has(`abilityShort.${code}`) ? t(`abilityShort.${code}`) : p.atributo ?? t("ability");
          return `${ability} ${value}`.trim();
        }
        case "BAB":
          return t("bab", { value });
        case "CHAR_LEVEL":
          return t("charLevel", { value });
        case "CLASS_LEVEL":
          return t("classLevel", { name: p.nombre ?? t("class"), value });
        case "CASTER_LEVEL":
          return t("casterLevel", { value });
        case "SKILL_RANKS":
          return t("skillRanks", { name: p.nombre ?? t("skill"), value });
        case "FEAT":
          return p.nombre ?? (p.featId ? t("featNumber", { id: p.featId }) : t("feat"));
        case "CAN_CAST":
          return p.nombre ? t("canCast", { name: p.nombre }) : t("canCastAny");
        case "MIN_LEVEL":
          return t("minLevel", { value });
        case "PROFICIENCY":
          return p.nombre ? t("proficiency", { name: p.nombre }) : t("kinds.PROFICIENCY");
        case "TEXT":
          return p.nombre ?? t("kinds.TEXT");
        default:
          return p.nombre ?? tipo;
      }
    },
    [t]
  );
}
