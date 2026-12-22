"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/config";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { getCodexSpell } from "@/api/codexApi";
import { getSpellById, getSpellClasses, type Spell, type SpellClass } from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { SpellStatBlock } from "@/components/spells/SpellStatBlock";
import { ROUTES } from "@/lib/routes";
import type { CodexSpell } from "@/types/codex";

/**
 * Ficha de un conjuro. La página de servidor le pasa el conjuro, sus datos del Codex (descriptores,
 * niveles por dominio, fuentes) y las clases ya cargados; si no pudo traerlos, se cargan acá.
 */
export function SpellView({
  id,
  slug,
  initialSpell,
  initialCodex,
  initialClasses,
}: {
  id: number;
  slug: string;
  initialSpell?: Spell;
  initialCodex?: CodexSpell;
  initialClasses?: SpellClass[];
}) {
  const validId = Number.isInteger(id) && id > 0;
  const t = useTranslations("spells");
  const listHref = ROUTES.codex.list(slug, "spells");
  // Idioma elegido con el botón ES/EN; sin elegir, el de la interfaz.
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const spell = useAsync(() => getSpellById(id, { lang }), [id, lang], { enabled: validId, initialData: initialSpell });
  const codex = useAsync(() => getCodexSpell(id), [id], { enabled: validId, initialData: initialCodex });
  const classes = useAsync(getSpellClasses, [], { initialData: initialClasses });
  const classNames = useMemo(
    () => Object.fromEntries((classes.data ?? []).map((c) => [c.code, c.name])),
    [classes.data]
  );

  if (!validId || spell.status === 404) {
    return (
      <EmptyState
        icon="sparkles"
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={<ButtonLink href={listHref}>{t("viewAll")}</ButtonLink>}
        className="my-12"
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={listHref} label={t("title")} />
      {spell.loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-64" />
        </div>
      ) : spell.error ? (
        <ErrorState message={spell.error} onRetry={spell.reload} />
      ) : spell.data ? (
        <SpellStatBlock
          spell={spell.data}
          codex={codex.data}
          classNames={classNames}
          toolbar={<ContentLanguageToggle item={spell.data} onChange={setLang} />}
        />
      ) : null}
    </div>
  );
}
