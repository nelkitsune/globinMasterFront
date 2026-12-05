"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { getErrorMessage } from "@/lib/errors";
import { Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Pagination, SearchInput, Skeleton, toast, type IconName } from "@/components/ui";

export type ContentItem = { id: number; name: string; detail?: string; href: string };

type Props = {
  /** Tipo de contenido: elige los textos de contentManager.<kind> (con género y número). */
  kind: "rule" | "feat" | "spell";
  icon: IconName;
  items: ContentItem[] | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onCreate: () => void;
  onEdit: (item: ContentItem) => void;
  onDelete: (item: ContentItem) => Promise<void>;
  emptyDescription: ReactNode;
  /** Búsqueda controlada por el padre (por ejemplo, búsqueda en el servidor). */
  search?: { value: string; onChange: (v: string) => void };
  pagination?: { page: number; totalPages: number; onChange: (p: number) => void };
};

const normalize = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Lista con búsqueda, alta, edición y borrado confirmado. */
export function ContentManager({ kind, icon, items, loading, error, onRetry, onCreate, onEdit, onDelete, emptyDescription, search, pagination }: Props) {
  const t = useTranslations("contentManager");
  const tk = useTranslations(`contentManager.${kind}`);
  const [localQuery, setLocalQuery] = useState("");
  const [deleting, setDeleting] = useState<ContentItem | null>(null);
  const [busy, setBusy] = useState(false);
  const query = search ? search.value : localQuery;

  const visible = useMemo(() => {
    const list = items ?? [];
    if (search || !localQuery.trim()) return list;
    const term = normalize(localQuery.trim());
    return list.filter((i) => normalize(i.name).includes(term));
  }, [items, localQuery, search]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await onDelete(deleting);
      toast.success(t("deleted", { name: deleting.name }));
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err, tk("deleteError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={query}
          onChange={(e) => (search ? search.onChange(e.target.value) : setLocalQuery(e.target.value))}
          placeholder={tk("searchPlaceholder")}
          aria-label={tk("searchLabel")}
          className="sm:w-80"
        />
        <Button icon="plus" onClick={onCreate}>{tk("new")}</Button>
      </div>

      {loading && !items ? (
        <div className="flex flex-col gap-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : visible.length === 0 ? (
        query.trim() ? (
          <EmptyState icon="search" title={t("noResults", { q: query.trim() })} />
        ) : (
          <EmptyState icon={icon} title={tk("emptyTitle")} description={emptyDescription} action={<Button icon="plus" onClick={onCreate}>{tk("create")}</Button>} />
        )
      ) : (
        <>
          <ul className={`divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper ${loading ? "opacity-60" : ""}`}>
            {visible.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <Link href={item.href} className="block truncate font-semibold hover:text-moss-700">{item.name}</Link>
                  {item.detail ? <p className="truncate text-sm text-ink-faint">{item.detail}</p> : null}
                </div>
                <IconButton icon="edit" size="sm" label={t("edit", { name: item.name })} onClick={() => onEdit(item)} />
                <IconButton icon="trash" size="sm" variant="danger" label={t("delete", { name: item.name })} onClick={() => setDeleting(item)} />
              </li>
            ))}
          </ul>
          {pagination ? <Pagination className="mt-6" {...pagination} disabled={loading} /> : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t("confirmTitle", { name: deleting?.name ?? "" })}
        description={tk("confirmDescription")}
        confirmLabel={t("confirmLabel")}
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
