"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SESSION_EXPIRED_EVENT } from "@/lib/http";
import { useAuthStore } from "@/store/useAuthStore";
import { toast } from "@/components/ui";

/** Restaura la sesión guardada y cierra la sesión cuando el backend la rechaza. */
export default function AuthHydration() {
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
      toast.info("Tu sesión venció. Iniciá sesión de nuevo.");
      router.push("/login");
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [logout, router]);

  return null;
}
