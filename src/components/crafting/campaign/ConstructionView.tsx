"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui";
import type { Construction, ConstructionStatus } from "@/types/craftingCampaign";

const TONE: Record<ConstructionStatus, "moss" | "blood" | "neutral"> = { MET: "moss", MISSING: "blood", UNKNOWN: "neutral" };

/**
 * Bloque «CONSTRUCCIÓN» del libro básico (capítulo 15, D-14): requisitos y coste. Con un perfil, cada requisito
 * dice si el fabricante lo cumple; sin perfil, solo el texto del libro.
 */
export function ConstructionView({ construction, compared = false, headingLevel = 3 }: {
  construction: Construction;
  compared?: boolean;
  /** 2 en la ficha del Codex (va al nivel de sus secciones); 3 dentro de la campaña. */
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const t = useTranslations("crafting.construction");
  const c = construction;
  return (
    <section aria-labelledby={`cons-${c.id}`} className="rounded-[var(--radius-card)] border border-line bg-vellum p-4 text-sm">
      <Heading id={`cons-${c.id}`} className="font-display text-base font-semibold">
        {t("title")} <span className="font-normal text-ink-faint">{t("page", { page: c.page })}</span>
      </Heading>
      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
        {c.casterLevel ? <div><dt className="inline text-ink-faint">{t("casterLevel")} </dt><dd className="inline font-semibold">{c.casterLevel}</dd></div> : null}
        {c.aura ? <div><dt className="inline text-ink-faint">{t("aura")} </dt><dd className="inline">{c.aura}</dd></div> : null}
        {c.costText ? <div><dt className="inline text-ink-faint">{t("cost")} </dt><dd className="inline font-semibold">{c.costText}</dd></div> : null}
      </dl>
      <p className="mt-2"><span className="text-ink-faint">{t("requirements")} </span>{c.requirementsText}</p>
      {compared ? (
        <>
          <ul className="mt-3 flex flex-col gap-1" aria-label={t("checked")}>
            {c.requirements.map((r) => (
              <li key={r.position} className="flex flex-wrap items-center gap-2">
                <Badge tone={TONE[r.status]}>{t(`status.${r.status}`)}</Badge>
                <span>{r.refName ?? r.text}</span>
                {r.creationFeat ? <span className="text-xs text-ink-faint">{t("creationFeat")}</span> : null}
                {r.anyGroup ? <span className="text-xs text-ink-faint">{t("alternative")}</span> : null}
              </li>
            ))}
          </ul>
          {c.missing !== null ? (
            <p className="mt-2 text-ink-soft">
              {t("summary", { missing: c.missing, unknown: c.unknown ?? 0 })}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
