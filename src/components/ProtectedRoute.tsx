"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/useAuthStore";
import { LoadingState } from "@/components/ui";

/** Muestra el contenido solo con sesión iniciada; si no, lleva al login. */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const t = useTranslations("pages");
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, isAuthenticated, router, pathname]);

  if (!hydrated || !isAuthenticated) {
    return <LoadingState label={t("checkingSession")} />;
  }
  return <>{children}</>;
}
