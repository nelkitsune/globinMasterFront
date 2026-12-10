"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { readLocaleCookie, writeLocaleCookie } from "@/i18n/client";
import { usePathname, useRouter } from "next/navigation";
import { SESSION_EXPIRED_EVENT } from "@/lib/http";
import { PRIVATE_PREFIXES, ROUTES } from "@/lib/routes";
import { onSessionMessage } from "@/lib/sessionChannel";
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
  const pathname = usePathname();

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

  // Sesión compartida entre ventanas: si otra cierra la sesión, esta también; si otra la inicia,
  // esta la adopta. Las páginas privadas y las de una campaña vuelven al login.
  useEffect(
    () =>
      onSessionMessage((msg) => {
        const auth = useAuthStore.getState();
        if (msg.type === "locale") {
          // La cookie ya la cambió la otra ventana: alcanza con volver a pedir la página.
          router.refresh();
          return;
        }
        if (msg.type === "login") {
          if (!auth.isAuthenticated) void auth.refreshSession().then(() => router.refresh());
          return;
        }
        if (!auth.isAuthenticated) return;
        auth.endSessionFromOtherWindow();
        toast.info(t("loggedOutElsewhere"));
        const needsSession =
          PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
          new URLSearchParams(window.location.search).has("campana");
        if (needsSession) router.push(`${ROUTES.login}?next=${encodeURIComponent(pathname + window.location.search)}`);
      }),
    [pathname, router, t]
  );

  return null;
}
