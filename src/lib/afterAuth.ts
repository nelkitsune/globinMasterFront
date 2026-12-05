import { readLocaleCookie, writeLocaleCookie } from "@/i18n/client";
import type { SessionUser } from "@/types/user";

type Router = { replace: (href: string) => void };

/**
 * Lleva al destino después de iniciar sesión o registrarse. Si el perfil tiene otro idioma que
 * el de este navegador, lo adopta con una navegación completa: así la página se vuelve a
 * renderizar en el servidor con el idioma nuevo (un router.refresh() competiría con la redirección).
 */
export function navigateAfterAuth(user: SessionUser | null, next: string, router: Router) {
  if (user?.locale && user.locale !== readLocaleCookie()) {
    writeLocaleCookie(user.locale);
    window.location.replace(next);
    return;
  }
  router.replace(next);
}
