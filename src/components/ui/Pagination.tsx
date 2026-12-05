import { cn } from "@/lib/cn";
import { IconButton } from "./Button";

type PaginationProps = {
  /** Página actual, empezando en 0 (como Spring Data). */
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
};

export function Pagination({ page, totalPages, onChange, disabled, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Paginación" className={cn("flex items-center justify-center gap-3", className)}>
      <IconButton
        icon="chevronLeft"
        label="Página anterior"
        variant="secondary"
        disabled={disabled || page <= 0}
        onClick={() => onChange(page - 1)}
      />
      <span className="tabular text-sm text-ink-soft">
        Página <strong className="text-ink">{page + 1}</strong> de {totalPages}
      </span>
      <IconButton
        icon="chevronRight"
        label="Página siguiente"
        variant="secondary"
        disabled={disabled || page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
      />
    </nav>
  );
}
