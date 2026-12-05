"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { getSpellById, getSpellClasses } from "@/api/spellsApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { SpellStatBlock } from "@/components/spells/SpellStatBlock";

export default function SpellPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const validId = Number.isInteger(id) && id > 0;

  const spell = useAsync(() => getSpellById(id), [id], { enabled: validId });
  const classes = useAsync(getSpellClasses, []);
  const classNames = useMemo(
    () => Object.fromEntries((classes.data ?? []).map((c) => [c.code, c.name])),
    [classes.data]
  );

  if (!validId || spell.status === 404) {
    return (
      <EmptyState
        icon="sparkles"
        title="No encontramos ese conjuro"
        description="Puede que haya sido eliminado o que sea contenido casero de otra persona."
        action={<ButtonLink href="/conjuros">Ver conjuros</ButtonLink>}
        className="my-12"
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href="/conjuros" label="Conjuros" />
      {spell.loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-64" />
        </div>
      ) : spell.error ? (
        <ErrorState message={spell.error} onRetry={spell.reload} />
      ) : spell.data ? (
        <SpellStatBlock spell={spell.data} classNames={classNames} />
      ) : null}
    </div>
  );
}
