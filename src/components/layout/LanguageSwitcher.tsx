"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { LOCALES, type AppLocale } from "@/i18n/config";
import { writeLocaleCookie } from "@/i18n/client";
import { updatePreferences } from "@/api/profileApi";
import { useAuthStore } from "@/store/useAuthStore";
import { announceSession } from "@/lib/sessionChannel";

/**
 * Cambia el idioma de la interfaz. Lo guarda en la cookie NEXT_LOCALE (persiste en este
 * navegador) y, si hay sesión, en el perfil (persiste entre dispositivos).
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("language");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const change = (next: AppLocale) => {
    if (next === locale) return;
    writeLocaleCookie(next);
    const { user, isAuthenticated, setUser } = useAuthStore.getState();
    if (isAuthenticated && user) {
      setUser({ ...user, locale: next });
      // Si falla, el idioma igual queda guardado en este navegador.
      updatePreferences({ locale: next }).catch(() => undefined);
    }
    // Las otras ventanas (flotantes viven en esta misma página; las independientes, no) también cambian.
    announceSession("locale");
    startTransition(() => router.refresh());
  };

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn("inline-flex rounded-full border border-line bg-paper p-0.5", pending && "opacity-60", className)}
    >
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={code === locale}
          title={t(code)}
          disabled={pending}
          onClick={() => change(code)}
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition-colors",
            code === locale ? "bg-moss-600 text-vellum" : "text-ink-soft hover:bg-moss-50 hover:text-ink"
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
