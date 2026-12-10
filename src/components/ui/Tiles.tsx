import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";
import { Badge } from "./Surface";

export type TileItem = {
  href: string;
  icon: IconName;
  title: string;
  text?: ReactNode;
  /** Insignia junto al título (por ejemplo "Próximamente"). */
  badge?: string;
  /** Nota al pie de la tarjeta (por ejemplo "Requiere cuenta"). */
  note?: string;
};

/**
 * Grilla de accesos (herramientas, sistemas de la biblioteca, secciones). Cada tarjeta es un
 * link; el título va en un h2 o h3 según dónde se use.
 */
export function TileGrid({
  items,
  headingLevel = 2,
  columns = 3,
  className,
}: {
  items: TileItem[];
  headingLevel?: 2 | 3;
  columns?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <ul
      className={cn(
        "grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2",
        columns === 3 && "lg:grid-cols-3",
        className
      )}
    >
      {items.map((item) => (
        <li key={item.href} className="bg-paper">
          <Link href={item.href} className="group flex h-full flex-col gap-3 p-6 transition-colors hover:bg-vellum">
            <span className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-moss-50 text-moss-700">
                <Icon name={item.icon} size={20} />
              </span>
              <Heading className="font-display text-xl font-bold group-hover:text-moss-700">{item.title}</Heading>
              {item.badge ? <Badge tone="brass">{item.badge}</Badge> : null}
            </span>
            {item.text ? <span className="text-ink-soft">{item.text}</span> : null}
            {item.note ? <span className="mt-auto text-sm text-ink-faint">{item.note}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Aviso de sección que todavía no existe (gestor de tiradas, sistemas sin contenido). */
export function ComingSoon({
  icon,
  badge,
  title,
  text,
  backHref,
  backLabel,
}: {
  icon: IconName;
  badge: string;
  title: string;
  text: ReactNode;
  backHref: string;
  backLabel: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-vellum/60 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-moss-50 text-moss-700">
        <Icon name={icon} size={24} />
      </span>
      <Badge tone="brass">{badge}</Badge>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="max-w-lg text-ink-soft">{text}</p>
      <Link href={backHref} className="mt-2 inline-flex items-center gap-1.5 font-semibold text-moss-700 hover:underline">
        <Icon name="arrowLeft" size={16} />
        {backLabel}
      </Link>
    </div>
  );
}
