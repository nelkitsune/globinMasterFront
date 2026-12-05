"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/useAuthStore";
import { LoadingState } from "@/components/ui";

/** Restringe una pantalla a administradores. */
export function AdminGuard({ children }: { children: ReactNode }) {
  const t = useTranslations("pages");
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAdmin = useAuthStore((s) => s.user?.role === "ADMIN");

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) router.replace("/login?next=/admin");
    else if (!isAdmin) router.replace("/");
  }, [hydrated, isAuthenticated, isAdmin, router]);

  if (!hydrated || !isAuthenticated || !isAdmin) {
    return <LoadingState label={t("checkingPermissions")} />;
  }
  return <>{children}</>;
}

export default AdminGuard;
