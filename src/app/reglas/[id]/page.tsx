"use client";

import { useParams } from "next/navigation";
import { getRule } from "@/api/rulesApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, Badge, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";

export default function RuleDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const validId = Number.isInteger(id) && id > 0;
  const rule = useAsync(() => getRule(id), [id], { enabled: validId });

  if (!validId || rule.status === 404) {
    return (
      <EmptyState
        icon="book"
        title="No encontramos esa regla"
        description="Puede que haya sido eliminada o que sea una regla casera de otra persona."
        action={<ButtonLink href="/reglas">Ver reglas</ButtonLink>}
        className="my-12"
      />
    );
  }

  const r = rule.data;
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={r?.isCustom ? "/reglas-caseras" : "/reglas"} label={r?.isCustom ? "Contenido casero" : "Reglas"} />
      {rule.loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-48" />
        </div>
      ) : rule.error ? (
        <ErrorState message={rule.error} onRetry={rule.reload} />
      ) : r ? (
        <article className="rounded-[var(--radius-card)] border border-line bg-paper">
          <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold sm:text-4xl">{r.name}</h1>
                {r.originalName && r.originalName !== r.name ? <p className="mt-1 italic text-ink-faint">{r.originalName}</p> : null}
              </div>
              <Badge tone={r.isCustom ? "brass" : "moss"}>{r.isCustom ? "Casera" : "Oficial"}</Badge>
            </div>
          </header>
          <div className="px-5 py-6 sm:px-8">
            <p className="prose-rules text-[1.05rem]">{r.description}</p>
          </div>
          {r.pages || r.books ? (
            <p className="border-t border-line px-5 py-4 text-sm text-ink-faint sm:px-8">
              Referencia: {[r.books, r.pages && `pág. ${r.pages}`].filter(Boolean).join(", ")}
            </p>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
