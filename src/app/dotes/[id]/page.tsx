"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { getFeatById } from "@/api/featsApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, Badge, ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { featTypeLabel, prereqLabel } from "@/components/feats/featDisplay";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line px-5 py-5 sm:px-8">
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      <div className="prose-rules text-[1.05rem] text-ink">{children}</div>
    </div>
  );
}

export default function FeatDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const validId = Number.isInteger(id) && id > 0;
  const feat = useAsync(() => getFeatById(id), [id], { enabled: validId });

  if (!validId || feat.status === 404) {
    return (
      <EmptyState
        icon="shield"
        title="No encontramos esa dote"
        description="Puede que haya sido eliminada o que sea contenido casero de otra persona."
        action={<ButtonLink href="/dotes">Ver dotes</ButtonLink>}
        className="my-12"
      />
    );
  }

  const f = feat.data;
  const homebrew = f?.ownerUserId != null;

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href="/dotes" label="Dotes" />
      {feat.loading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-64" />
        </div>
      ) : feat.error ? (
        <ErrorState message={feat.error} onRetry={feat.reload} />
      ) : f ? (
        <article className="rounded-[var(--radius-card)] border border-line bg-paper">
          <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold sm:text-4xl">
                  {f.name}
                  {f.tipo?.[0] ? <span className="ml-2 text-2xl font-medium text-ink-faint">({featTypeLabel(f.tipo[0])})</span> : null}
                </h1>
                {f.originalName && f.originalName !== f.name ? <p className="mt-1 italic text-ink-faint">{f.originalName}</p> : null}
              </div>
              <Badge tone={homebrew ? "brass" : "moss"}>{homebrew ? "Casera" : "Oficial"}</Badge>
            </div>
            {f.descripcion ? <p className="mt-3 text-lg italic text-ink-soft">{f.descripcion}</p> : null}
          </header>

          <div className="px-5 py-5 sm:px-8">
            <h2 className="mb-2 text-xl font-semibold">Prerrequisitos</h2>
            {f.prereqGroups && f.prereqGroups.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {f.prereqGroups.map((p, i) => (
                  <li key={i}>
                    {p.featId ? (
                      <Link
                        href={`/dotes/${p.featId}`}
                        className="inline-flex rounded-full border border-moss-200 bg-moss-50 px-3 py-1 text-sm font-semibold text-moss-800 hover:border-moss-400"
                      >
                        {prereqLabel(p)}
                      </Link>
                    ) : (
                      <span className="inline-flex rounded-full border border-line-strong bg-parchment px-3 py-1 text-sm font-semibold text-ink-soft">
                        {prereqLabel(p)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-soft">Ninguno.</p>
            )}
          </div>

          <Block title="Beneficio">{f.benefit || "—"}</Block>
          {f.normal ? <Block title="Normal">{f.normal}</Block> : null}
          {f.special ? <Block title="Especial">{f.special}</Block> : null}

          {f.source || (homebrew && f.ownerUsername) ? (
            <p className="border-t border-line px-5 py-4 text-sm text-ink-faint sm:px-8">
              {f.source ? `Fuente: ${f.source}` : null}
              {homebrew && f.ownerUsername ? `${f.source ? " · " : ""}Creada por ${f.ownerUsername}` : null}
            </p>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
