"use client";

import Link from "next/link";
import { useId } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { PageHeader, Select } from "@/components/ui";
import { EDITIONS, editionBySlug, kindGroupsOf, type CodexKind, type GameSystem } from "@/lib/codex/editions";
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

/**
 * Tipos de la edición agrupados por tema (Personaje, Magia, Equipo, Reglas). En escritorio, pestañas
 * como enlaces; en el celular, un selector con los mismos grupos (las pestañas se cortaban). Cambiar de
 * tipo conserva el texto y los libros: es la misma edición.
 */
export function KindTabs({ slug, kind }: { slug: string; kind: CodexKind }) {
  const t = useTranslations("codex");
  const router = useRouter();
  const search = useSearchParams();
  const selectId = useId();
  const groups = kindGroupsOf(editionBySlug(slug)!.code);
  const href = (k: CodexKind) => listHref(slug, k, new URLSearchParams(search.toString()), KEEP_ON_KIND_CHANGE);
  return (
    <>
      <div className="flex flex-col gap-1.5 lg:hidden">
        <label htmlFor={selectId} className="text-sm font-semibold text-ink-soft">{t("kindsLabel")}</label>
        <Select id={selectId} value={kind} onChange={(e) => router.push(href(e.target.value as CodexKind))}>
          {groups.map(({ group, kinds }) => (
            <optgroup key={group} label={t(`kindGroups.${group}`)}>
              {kinds.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
            </optgroup>
          ))}
        </Select>
      </div>
      <nav aria-label={t("kindsLabel")} className="hidden flex-wrap items-end gap-y-2 shadow-[inset_0_-1px_0_var(--color-line)] lg:flex">
        {groups.map(({ group, kinds }, i) => (
          <div key={group} className={cn("flex flex-col", i > 0 && "ml-2 border-l border-line pl-2")}>
            <span id={`${selectId}-${group}`} className="px-3 text-[0.7rem] font-semibold uppercase tracking-wide text-ink-faint">
              {t(`kindGroups.${group}`)}
            </span>
            <ul aria-labelledby={`${selectId}-${group}`} className="flex">
              {kinds.map((k) => {
                const active = k === kind;
                return (
                  <li key={k}>
                    <Link
                      href={href(k)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block whitespace-nowrap border-b-2 px-3 py-2 font-semibold transition-colors",
                        active ? "border-moss-600 text-moss-800" : "border-transparent text-ink-soft hover:text-ink"
                      )}
                    >
                      {t(`kinds.${k}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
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
