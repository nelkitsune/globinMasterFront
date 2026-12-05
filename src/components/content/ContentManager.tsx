"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { getErrorMessage } from "@/lib/errors";
import { Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Pagination, SearchInput, Skeleton, toast, type IconName } from "@/components/ui";

export type ContentItem = { id: number; name: string; detail?: string; href: string };

type Props = {
  noun: { singular: string; plural: string; article: "el" | "la" };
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
export function ContentManager({ noun, icon, items, loading, error, onRetry, onCreate, onEdit, onDelete, emptyDescription, search, pagination }: Props) {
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
      toast.success(`Se eliminó «${deleting.name}».`);
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err, `No se pudo eliminar ${noun.article} ${noun.singular}.`));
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
          placeholder={`Buscar ${noun.plural}…`}
          aria-label={`Buscar ${noun.plural}`}
          className="sm:w-80"
        />
        <Button icon="plus" onClick={onCreate}>{noun.article === "la" ? "Nueva" : "Nuevo"} {noun.singular}</Button>
      </div>

      {loading && !items ? (
        <div className="flex flex-col gap-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : visible.length === 0 ? (
        query.trim() ? (
          <EmptyState icon="search" title={`Ningún resultado para “${query.trim()}”`} />
        ) : (
          <EmptyState icon={icon} title={`Todavía no hay ${noun.plural}`} description={emptyDescription} action={<Button icon="plus" onClick={onCreate}>Crear {noun.singular}</Button>} />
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
                <IconButton icon="edit" size="sm" label={`Editar ${item.name}`} onClick={() => onEdit(item)} />
                <IconButton icon="trash" size="sm" variant="danger" label={`Eliminar ${item.name}`} onClick={() => setDeleting(item)} />
              </li>
            ))}
          </ul>
          {pagination ? <Pagination className="mt-6" {...pagination} disabled={loading} /> : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`¿Eliminar «${deleting?.name}»?`}
        description={`Se borra definitivamente y deja de estar disponible en las campañas donde estaba habilitad${noun.article === "la" ? "a" : "o"}.`}
        confirmLabel="Eliminar"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
