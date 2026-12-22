"use client";

import { AppImage } from "@/components/ui/AppImage";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, ButtonLink, Icon, IconButton } from "@/components/ui";
import { ROUTES } from "@/lib/routes";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NavDropdown, isActivePath, type NavLinkItem, type NavSection } from "./NavDropdown";

type NavGroup = { key: "tools" | "library"; label: string; sections: NavSection[]; footer: NavLinkItem };

/**
 * Organización de la navegación: campañas primero, después las herramientas de mesa y, al final,
 * la biblioteca de consulta por sistema de rol. Un sistema nuevo se suma en la sección de la
 * biblioteca (y su ruta en src/lib/routes.ts).
 */
function useNavGroups(isAuthenticated: boolean): NavGroup[] {
  const t = useTranslations("nav");
  return [
    {
      key: "tools",
      label: t("tools"),
      sections: [
        {
          links: [
            { href: ROUTES.tools.initiative, label: t("initiativeTool") },
            { href: ROUTES.tools.dice, label: t("diceTool") },
            { href: ROUTES.tools.crafting, label: t("craftingTool") },
          ],
        },
      ],
      footer: { href: ROUTES.tools.index, label: t("viewTools") },
    },
    {
      key: "library",
      label: t("library"),
      sections: [
        {
          heading: t("pathfinder"),
          links: [
            { href: ROUTES.pf.rules, label: t("rules") },
            { href: ROUTES.pf.feats, label: t("feats") },
            { href: ROUTES.pf.spells, label: t("spells") },
            { href: ROUTES.codex.list("pf1", "classes"), label: t("classes") },
            { href: ROUTES.codex.list("pf1", "races"), label: t("races") },
            { href: ROUTES.codex.list("pf1", "items"), label: t("items") },
          ],
        },
        {
          links: [
            { href: ROUTES.library.dnd, label: t("dnd"), badge: t("soon") },
            { href: ROUTES.library.others, label: t("otherSystems"), badge: t("soon") },
            ...(isAuthenticated ? [{ href: ROUTES.library.homebrew, label: t("homebrew") }] : []),
          ],
        },
      ],
      footer: { href: ROUTES.library.index, label: t("viewLibrary") },
    },
  ];
}

const isActive = isActivePath;

function Avatar({ name, url }: { name: string; url?: string | null }) {
  const initial = (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-moss-600 text-sm font-bold text-vellum">
      {name.charAt(0).toUpperCase()}
    </span>
  );
  if (url) {
    return <AppImage src={url} alt="" width={32} height={32} className="h-8 w-8 rounded-full border border-line object-cover" fallback={initial} />;
  }
  return initial;
}

function MobileLink({ href, label, badge, active }: { href: string; label: string; badge?: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center justify-between gap-2 border-b border-line py-3 font-display text-xl",
        active ? "font-bold text-moss-800" : "text-ink"
      )}
    >
      <span className="flex items-center gap-2">
        {label}
        {badge ? <Badge tone="brass">{badge}</Badge> : null}
      </span>
      {active ? <span className="h-2 w-2 rounded-full bg-moss-600" /> : null}
    </Link>
  );
}

function UserMenu() {
  const t = useTranslations("nav");
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const name = user.username || user.email;

  const itemClass = "flex w-full items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm hover:bg-moss-50";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 hover:bg-moss-50"
      >
        <Avatar name={name} url={user.avatar_url} />
        <span className="max-w-[10rem] truncate text-sm font-semibold">{name}</span>
        <Icon name="chevronDown" size={16} className="text-ink-faint" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-56 rounded-[var(--radius-card)] border border-line bg-paper p-1.5 shadow-[var(--shadow-float)] animate-dialog-in"
        >
          <div className="border-b border-line px-3 pb-2 pt-1.5">
            <p className="truncate text-sm font-semibold">{user.username}</p>
            <p className="truncate text-xs text-ink-faint">{user.email}</p>
          </div>
          <div className="pt-1.5">
            <Link role="menuitem" href={ROUTES.profile} className={itemClass} onClick={() => setOpen(false)}>
              <Icon name="user" size={16} /> {t("profile")}
            </Link>
            {user.role === "ADMIN" ? (
              <Link role="menuitem" href={ROUTES.admin} className={itemClass} onClick={() => setOpen(false)}>
                <Icon name="key" size={16} /> {t("admin")}
              </Link>
            ) : null}
            <button
              role="menuitem"
              type="button"
              className={cn(itemClass, "text-blood hover:bg-blood-soft")}
              onClick={() => {
                setOpen(false);
                logout();
                router.push(ROUTES.login);
              }}
            >
              <Icon name="logout" size={16} /> {t("logout")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function NavBar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const groups = useNavGroups(isAuthenticated);
  const topLinks = [
    { href: ROUTES.home, label: t("home") },
    ...(isAuthenticated ? [{ href: ROUTES.campaigns, label: t("myCampaigns") }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line">
      {/* El desenfoque va en una capa aparte: un backdrop-filter en el <header> lo volvería el
          contenedor del menú móvil (position: fixed) y el panel quedaría con 1 px de alto. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85" />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-moss-600 focus:px-3 focus:py-2 focus:text-vellum"
      >
        {t("skipToContent")}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-moss-700">
          <BrandMark />
          <span className="font-display text-xl font-bold tracking-tight text-ink">Goblin Master</span>
        </Link>

        <nav aria-label={t("mainLabel")} className="hidden flex-1 lg:block">
          <ul className="flex items-center gap-1">
            {topLinks.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-[var(--radius-control)] px-3 py-2 text-[0.95rem] font-semibold transition-colors",
                      active ? "text-moss-800" : "text-ink-soft hover:bg-moss-50 hover:text-ink"
                    )}
                  >
                    {item.label}
                    {active ? <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-moss-600" /> : null}
                  </Link>
                </li>
              );
            })}
            {groups.map((group) => (
              <li key={group.key}>
                <NavDropdown label={group.label} sections={group.sections} footer={group.footer} />
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <LanguageSwitcher />
          {!hydrated ? null : isAuthenticated ? (
            <UserMenu />
          ) : (
            <>
              <ButtonLink href={ROUTES.login} variant="ghost" size="sm">
                {t("login")}
              </ButtonLink>
              <ButtonLink href={ROUTES.register} size="sm">
                {t("register")}
              </ButtonLink>
            </>
          )}
        </div>

        <IconButton
          icon={mobileOpen ? "x" : "menu"}
          label={mobileOpen ? t("closeMenu") : t("openMenu")}
          aria-expanded={mobileOpen}
          aria-controls="menu-movil"
          className="ml-auto lg:hidden"
          onClick={() => setMobileOpen((v) => !v)}
        />
      </div>

      {mobileOpen ? (
        <div id="menu-movil" className="fixed inset-x-0 bottom-0 top-16 z-30 overflow-y-auto border-t border-line bg-paper lg:hidden">
          <nav aria-label={t("mainLabel")} className="mx-auto max-w-6xl px-4 py-4">
            <ul className="flex flex-col">
              {topLinks.map((item) => (
                <li key={item.href}>
                  <MobileLink href={item.href} label={item.label} active={isActive(pathname, item.href)} />
                </li>
              ))}
            </ul>
            {groups.map((group) => (
              <section key={group.key} aria-labelledby={`movil-${group.key}`} className="mt-5">
                <h2 id={`movil-${group.key}`} className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
                  {group.label}
                </h2>
                {group.sections.map((section, i) => (
                  <div key={section.heading ?? i}>
                    {section.heading ? <p className="mt-3 text-sm font-semibold text-ink-soft">{section.heading}</p> : null}
                    <ul className="flex flex-col">
                      {section.links.map((link) => (
                        <li key={link.href}>
                          <MobileLink href={link.href} label={link.label} badge={link.badge} active={isActive(pathname, link.href)} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <Link href={group.footer.href} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-moss-700 hover:underline">
                  {group.footer.label}
                  <Icon name="chevronRight" size={14} />
                </Link>
              </section>
            ))}
            <div className="mt-6 flex flex-col gap-2">
              <LanguageSwitcher className="mb-2 self-start" />
              {isAuthenticated && user ? (
                <>
                  <div className="mb-2 flex items-center gap-3">
                    <Avatar name={user.username || user.email} url={user.avatar_url} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{user.username}</p>
                      <p className="truncate text-sm text-ink-faint">{user.email}</p>
                    </div>
                  </div>
                  <ButtonLink href={ROUTES.profile} variant="secondary" icon="user">
                    {t("profile")}
                  </ButtonLink>
                  {user.role === "ADMIN" ? (
                    <ButtonLink href={ROUTES.admin} variant="secondary" icon="key">
                      {t("admin")}
                    </ButtonLink>
                  ) : null}
                  <button
                    type="button"
                    className="mt-2 inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold text-blood hover:bg-blood-soft"
                    onClick={() => {
                      logout();
                      router.push(ROUTES.login);
                    }}
                  >
                    <Icon name="logout" /> {t("logout")}
                  </button>
                </>
              ) : (
                <>
                  <ButtonLink href={ROUTES.login} variant="secondary">
                    {t("login")}
                  </ButtonLink>
                  <ButtonLink href={ROUTES.register}>{t("register")}</ButtonLink>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
