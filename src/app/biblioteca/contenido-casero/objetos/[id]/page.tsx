"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/ProtectedRoute";
import { getItem } from "@/api/itemsApi";
import { useAsync } from "@/hooks/useAsync";
import { BackLink, Badge, Button, ButtonLink, EmptyState, ErrorState, Skeleton, toast } from "@/components/ui";
import { ContentLanguageToggle } from "@/components/content/ContentLanguageToggle";
import { BookBlocks } from "@/components/codex/BookBlocks";
import { EditionBadge } from "@/components/codex/CodexBits";
import { ItemBody } from "@/components/codex/TypeView";
import { ItemFormModal } from "@/components/items/ItemFormModal";
import { textWithTables } from "@/lib/codex/featText";
import { ROUTES } from "@/lib/routes";
import { useAuthStore } from "@/store/useAuthStore";
import type { AppLocale } from "@/i18n/config";

/**
 * Ficha de un objeto casero. La ven su autor, un administrador y los miembros de las campañas donde está
 * habilitado (para el resto, el backend responde 404). Lo edita su autor o un administrador.
 */
function HomebrewItem({ id }: { id: number }) {
  const t = useTranslations("homebrewItem");
  const tw = useTranslations("workspace");
  const user = useAuthStore((s) => s.user);
  const [lang, setLang] = useState<AppLocale | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const detail = useAsync(() => getItem(id, { lang }), [id, lang]);
  const d = detail.data;
  const head = d?.item.head;
  const canEdit = Boolean(d && user && (d.ownerId === user.id || user.role === "ADMIN"));
  const blocks = d ? textWithTables(d.description, d.extra.bookTables) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={ROUTES.library.homebrew} label={t("back")} />
      {detail.loading && !d ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-48" />
        </div>
      ) : detail.status === 404 ? (
        <EmptyState icon="search" title={t("notFound")} description={t("notFoundDescription")} className="my-12" />
      ) : detail.error && !d ? (
        <ErrorState message={detail.error} onRetry={detail.reload} />
      ) : d && head ? (
        <article lang={head.contentLocale} className="rounded-[var(--radius-card)] border border-line bg-paper">
          <header className="border-b-2 border-moss-600 px-5 pb-4 pt-5 sm:px-8 sm:pt-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="min-w-0 text-3xl font-bold sm:text-4xl">{head.name}</h1>
              <div className="flex items-center gap-2">
                <EditionBadge edition={head.edition} />
                <Badge tone={d.homebrew ? "brass" : "moss"}>{d.homebrew ? t("homebrew") : t("official")}</Badge>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {canEdit && d.homebrew ? (
                <Button variant="secondary" size="sm" icon="edit" onClick={() => setEditing(true)}>{t("edit")}</Button>
              ) : null}
              <ButtonLink href={ROUTES.library.duplicateItem(head.id)} variant="secondary" size="sm" icon="copy">{t("duplicate")}</ButtonLink>
            </div>
            <ContentLanguageToggle item={head} onChange={setLang} disabled={detail.loading} className="mt-4" />
          </header>
          <ItemBody item={d.item} extra={d.extra} slug="pf1" />
          {blocks ? (
            <div className="border-t border-line px-5 py-6 sm:px-8">
              <BookBlocks blocks={blocks} />
            </div>
          ) : d.description ? (
            <div className="border-t border-line px-5 py-6 sm:px-8">
              <p className="prose-rules text-[1.05rem]">{d.description}</p>
            </div>
          ) : null}
        </article>
      ) : null}
      {canEdit ? (
        <ItemFormModal
          open={editing}
          itemId={id}
          scopeNote={tw("scopeHomebrew")}
          onClose={() => setEditing(false)}
          onSaved={() => {
            toast.success(tw("updated.item"));
            detail.reload();
          }}
        />
      ) : null}
    </div>
  );
}

export default function HomebrewItemPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  return (
    <ProtectedRoute>
      <HomebrewItem id={id} />
    </ProtectedRoute>
  );
}
