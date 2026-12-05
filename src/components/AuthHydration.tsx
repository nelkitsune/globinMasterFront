"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { readLocaleCookie, writeLocaleCookie } from "@/i18n/client";
import { useRouter } from "next/navigation";
import { SESSION_EXPIRED_EVENT } from "@/lib/http";
import { useAuthStore } from "@/store/useAuthStore";
import { toast } from "@/components/ui";

/**
 * Restaura la sesión (si la cookie indica que hay una) y la cierra cuando el backend la rechaza.
 */
export default function AuthHydration() {
  const t = useTranslations("errors");
  const hydrate = useAuthStore((s) => s.hydrate);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();

  // Al cargar la página: si el perfil tiene otro idioma que este navegador, adopta el del perfil.
  // (Después del login lo hace la propia página de login, antes de redirigir.)
  useEffect(() => {
    hydrate().then(() => {
      const locale = useAuthStore.getState().user?.locale;
      if (locale && locale !== readLocaleCookie()) {
        writeLocaleCookie(locale);
        router.refresh();
      }
    });
  }, [hydrate, router]);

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

  return null;
}
