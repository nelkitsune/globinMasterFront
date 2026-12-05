import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Superficie de papel con borde fino: el contenedor base de la interfaz. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-[var(--radius-card)] border border-line bg-paper", className)}
      {...rest}
    />
  );
}

/** Sección con título dentro de una página (detalle de campaña, perfil, etc.). */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  id,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <section aria-labelledby={id ? `${id}-title` : undefined}>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={id ? `${id}-title` : undefined} className="text-2xl font-semibold">
              {title}
            </h2>
            {description ? <p className="mt-1 text-ink-soft">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
        {children}
      </section>
    </Card>
  );
}

type BadgeTone = "neutral" | "moss" | "brass" | "blood";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-parchment text-ink-soft border-line-strong",
  moss: "bg-moss-50 text-moss-800 border-moss-200",
  brass: "bg-brass-soft text-brass-deep border-brass/40",
  blood: "bg-blood-soft text-blood-deep border-blood/25",
};

export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/** Par etiqueta/valor para fichas (conjuros, dotes, personajes). */
export function DataItem({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-sm text-ink-faint">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink break-words">{children}</dd>
    </div>
  );
}
