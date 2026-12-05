"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { readLocaleCookie, writeLocaleCookie } from "@/i18n/client";
import { useRouter } from "next/navigation";
import { SESSION_EXPIRED_EVENT } from "@/lib/http";
import { useAuthStore } from "@/store/useAuthStore";
import { toast } from "@/components/ui";

/**
 * Restaura la sesión guardada y cierra la sesión cuando el backend la rechaza.
 * Si el perfil tiene otro idioma que el de este navegador, adopta el del perfil.
 */
export default function AuthHydration() {
  const t = useTranslations("errors");
  const profileLocale = useAuthStore((s) => s.user?.locale);
  const hydrate = useAuthStore((s) => s.hydrate);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const onExpired = () => {
      if (!useAuthStore.getState().isAuthenticated) return;
      logout();
      toast.info(t("sessionExpired"));
      router.push("/login");
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [logout, router, t]);

  useEffect(() => {
    if (profileLocale && profileLocale !== readLocaleCookie()) {
      writeLocaleCookie(profileLocale);
      router.refresh();
    }
  }, [profileLocale, router]);

  return null;
}
