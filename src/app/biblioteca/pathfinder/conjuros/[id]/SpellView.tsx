"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/config";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { getSpellById, getSpellClasses, type Spell, type SpellClass } from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { SpellStatBlock } from "@/components/spells/SpellStatBlock";
import { ROUTES } from "@/lib/routes";

/**
 * Ficha de un conjuro. La página de servidor le pasa el conjuro y las clases ya cargados
 * (`initialSpell`, `initialClasses`); si no pudo traerlos, se cargan acá.
 */
export function SpellView({ id, initialSpell, initialClasses }: { id: number; initialSpell?: Spell; initialClasses?: SpellClass[] }) {
  const validId = Number.isInteger(id) && id > 0;

  const t = useTranslations("spells");
  // Idioma elegido con el botón ES/EN; sin elegir, el de la interfaz.
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const spell = useAsync(() => getSpellById(id, { lang }), [id, lang], { enabled: validId, initialData: initialSpell });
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
        action={<ButtonLink href={ROUTES.pf.spells}>{t("viewAll")}</ButtonLink>}
        className="my-12"
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={ROUTES.pf.spells} label={t("title")} />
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
          classNames={classNames}
          toolbar={<ContentLanguageToggle item={spell.data} onChange={setLang} />}
        />
      ) : null}
    </div>
  );
}
