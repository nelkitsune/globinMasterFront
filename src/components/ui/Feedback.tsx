import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";
import { useTranslations } from "next-intl";

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={cn("animate-spin", className)}
      role="presentation"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Bloque gris animado que ocupa el lugar del contenido mientras carga. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rounded-[var(--radius-control)] bg-line/70 animate-shimmer", className)} />;
}

/** Indicador de carga para una sección completa. */
export function LoadingState({ label, className }: { label?: string; className?: string }) {
  const t = useTranslations("common");
  label ??= t("loading");
  return (
    <div role="status" className={cn("flex items-center justify-center gap-3 py-16 text-ink-soft", className)}>
      <Spinner size={20} />
      <span>{label}</span>
    </div>
  );
}

type EmptyStateProps = {
  icon?: IconName;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Nivel del título. h2 por defecto (cuelga del h1 de la página); h3 dentro de una sección con h2. */
  headingLevel?: 2 | 3;
};

/** Estado vacío: explica qué falta y ofrece la acción para resolverlo. */
export function EmptyState({ icon = "scroll", title, description, action, className, headingLevel = 2 }: EmptyStateProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-vellum/60 px-6 py-12 text-center",
        className
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-moss-50 text-moss-700">
        <Icon name={icon} size={22} />
      </span>
      <Heading className="text-xl font-semibold">{title}</Heading>
      {description ? <div className="max-w-md text-ink-soft">{description}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

type AlertTone = "error" | "success" | "info" | "warning";

const toneStyles: Record<AlertTone, { box: string; icon: IconName }> = {
  error: { box: "border-blood/30 bg-blood-soft text-blood-deep", icon: "alert" },
  success: { box: "border-moss-300 bg-moss-50 text-moss-800", icon: "check" },
  info: { box: "border-line-strong bg-vellum text-ink-soft", icon: "info" },
  warning: { box: "border-brass/40 bg-brass-soft text-brass-deep", icon: "alert" },
};

/** Mensaje en línea (errores de formulario, avisos dentro de una sección). */
export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { box, icon } = toneStyles[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm", box, className)}
    >
      <Icon name={icon} size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={title ? "mt-0.5" : undefined}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0 self-center">{action}</div> : null}
    </div>
  );
}

/** Error al cargar una sección, con opción de reintentar. */
export function ErrorState({ message, onRetry, className }: { message: string; onRetry?: () => void; className?: string }) {
  const t = useTranslations("common");
  return (
    <Alert
      tone="error"
      title={t("loadError")}
      className={className}
      action={
        onRetry ? (
          <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2 hover:no-underline">
            {t("retry")}
          </button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}
