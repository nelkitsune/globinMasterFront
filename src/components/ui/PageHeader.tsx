import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  className?: string;
};

/** Encabezado de página: título, descripción opcional, acciones y enlace para volver. */
export function PageHeader({ title, description, actions, back, className }: PageHeaderProps) {
  return (
    <header className={cn("mb-8", className)}>
      {back ? (
        <Link
          href={back.href}
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-moss-700 hover:text-moss-900"
        >
          <Icon name="arrowLeft" size={16} />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          {description ? <p className="mt-2 text-lg text-ink-soft">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

/** Enlace para volver a la pantalla anterior, sin encabezado. */
export function BackLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-moss-700 hover:text-moss-900", className)}
    >
      <Icon name="arrowLeft" size={16} />
      {label}
    </Link>
  );
}
