import { cn } from "@/lib/cn";
import { IconButton } from "./Button";
import { useTranslations } from "next-intl";

type PaginationProps = {
  /** Página actual, empezando en 0 (como Spring Data). */
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
};

export function Pagination({ page, totalPages, onChange, disabled, className }: PaginationProps) {
  const t = useTranslations("common");
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={t("pagination")} className={cn("flex items-center justify-center gap-3", className)}>
      <IconButton
        icon="chevronLeft"
        label={t("previousPage")}
        variant="secondary"
        disabled={disabled || page <= 0}
        onClick={() => onChange(page - 1)}
      />
      <span className="tabular text-sm text-ink-soft">
        {t.rich("pageOf", { page: page + 1, total: totalPages, strong: (chunks) => <strong className="text-ink">{chunks}</strong> })}
      </span>
      <IconButton
        icon="chevronRight"
        label={t("nextPage")}
        variant="secondary"
        disabled={disabled || page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
      />
    </nav>
  );
}
