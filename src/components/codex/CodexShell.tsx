"use client";

import Link from "next/link";
import { useId } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { PageHeader, Select } from "@/components/ui";
import { EDITIONS, editionBySlug, kindsOf, type CodexKind, type GameSystem } from "@/lib/codex/editions";
import { KEEP_ON_EDITION_CHANGE, KEEP_ON_KIND_CHANGE, keepOnly, parseState, serializeState } from "@/lib/codex/filters";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/cn";

/** Ruta de la lista conservando solo algunas claves de la búsqueda actual. */
function listHref(slug: string, kind: CodexKind, search: URLSearchParams, keep: readonly string[]): string {
  const qs = serializeState(keepOnly(parseState(search), keep));
  return `${ROUTES.codex.list(slug, kind)}${qs ? `?${qs}` : ""}`;
}

/**
 * Selector de sistema y edición. Cambiar de edición conserva solo el texto buscado: libros, clases y
 * escuelas son de la edición anterior y darían 400 (o, peor, resultados vacíos sin explicación).
 */
export function EditionSelector({ slug, kind }: { slug: string; kind: CodexKind }) {
  const t = useTranslations("codex");
  const router = useRouter();
  const search = useSearchParams();
  const id = useId();
  const systems: GameSystem[] = ["pathfinder", "dnd"];
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink-soft">{t("editionLabel")}</label>
      <Select
        id={id}
        value={slug}
        onChange={(e) => router.push(listHref(e.target.value, kind, new URLSearchParams(search.toString()), KEEP_ON_EDITION_CHANGE))}
        className="h-9 w-auto"
      >
        {systems.map((s) => (
          <optgroup key={s} label={t(`systems.${s}`)}>
            {EDITIONS.filter((e) => e.system === s).map((e) => (
              <option key={e.slug} value={e.slug}>{t(`editions.${e.code}`)}</option>
            ))}
          </optgroup>
        ))}
      </Select>
    </div>
  );
}

/** Pestañas de los tipos de la edición como enlaces (conservan el texto y los libros: misma edición). */
export function KindTabs({ slug, kind }: { slug: string; kind: CodexKind }) {
  const t = useTranslations("codex");
  const search = useSearchParams();
  return (
    <nav aria-label={t("kindsLabel")} className="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-line)]">
      {kindsOf(editionBySlug(slug)!.code).map((k) => {
        const active = k === kind;
        return (
          <Link
            key={k}
            href={listHref(slug, k, new URLSearchParams(search.toString()), KEEP_ON_KIND_CHANGE)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap border-b-2 px-4 py-2.5 font-semibold transition-colors",
              active ? "border-moss-600 text-moss-800" : "border-transparent text-ink-soft hover:text-ink"
            )}
          >
            {t(`kinds.${k}`)}
          </Link>
        );
      })}
    </nav>
  );
}

/** Encabezado común de las listas del Codex: título, edición y pestañas de tipo. */
export function CodexShell({ slug, kind, children }: { slug: string; kind: CodexKind; children: React.ReactNode }) {
  const t = useTranslations("codex");
  const edition = editionBySlug(slug)!;
  return (
    <>
      <PageHeader
        back={{ href: edition.system === "pathfinder" ? ROUTES.library.pathfinder : ROUTES.library.dnd, label: t(`systems.${edition.system}`) }}
        title={`${t(`kinds.${kind}`)} · ${t(`editions.${edition.code}`)}`}
        description={t(`descriptions.${kind}`)}
        actions={<EditionSelector slug={slug} kind={kind} />}
      />
      <KindTabs slug={slug} kind={kind} />
      <div className="mt-6">{children}</div>
    </>
  );
}
