"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Badge, Icon } from "@/components/ui";

export type NavLinkItem = { href: string; label: string; badge?: string };
export type NavSection = { heading?: string; links: NavLinkItem[] };

export const isActivePath = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/**
 * Desplegable de la barra principal con el patrón "disclosure" de navegación: un botón con
 * aria-expanded que muestra una lista de links (no es un role="menu"). Se cierra con Escape
 * (devolviendo el foco al botón), con un clic afuera, al sacar el foco y al cambiar de ruta.
 */
export function NavDropdown({ label, sections, footer }: { label: string; sections: NavSection[]; footer?: NavLinkItem }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const allLinks = [...sections.flatMap((s) => s.links), ...(footer ? [footer] : [])];
  const active = allLinks.some((l) => isActivePath(pathname, l.href));

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const linkClass = (href: string) =>
    cn(
      "flex items-center justify-between gap-2 rounded-[var(--radius-control)] px-3 py-2 text-sm",
      isActivePath(pathname, href) ? "bg-moss-50 font-semibold text-moss-800" : "text-ink hover:bg-moss-50"
    );

  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(e) => {
        if (open && !ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative inline-flex items-center gap-1 rounded-[var(--radius-control)] px-3 py-2 text-[0.95rem] font-semibold transition-colors",
          active ? "text-moss-800" : "text-ink-soft hover:bg-moss-50 hover:text-ink"
        )}
      >
        {label}
        <Icon name="chevronDown" size={16} className={cn("transition-transform", open && "rotate-180")} />
        {active ? <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-moss-600" /> : null}
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute left-0 top-full z-40 mt-2 w-64 rounded-[var(--radius-card)] border border-line bg-paper p-1.5 shadow-[var(--shadow-float)]"
      >
        {sections.map((section, i) => (
          <div key={section.heading ?? i} className={cn(i > 0 && "mt-1 border-t border-line pt-1")}>
            {section.heading ? (
              <p className="px-3 pb-1 pt-1.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">{section.heading}</p>
            ) : null}
            <ul>
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActivePath(pathname, link.href) ? "page" : undefined}
                    className={linkClass(link.href)}
                  >
                    {link.label}
                    {link.badge ? <Badge tone="brass">{link.badge}</Badge> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {footer ? (
          <div className="mt-1 border-t border-line pt-1">
            <Link
              href={footer.href}
              aria-current={pathname === footer.href ? "page" : undefined}
              className="flex items-center gap-1.5 rounded-[var(--radius-control)] px-3 py-2 text-sm font-semibold text-moss-700 hover:bg-moss-50"
            >
              {footer.label}
              <Icon name="chevronRight" size={14} />
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
