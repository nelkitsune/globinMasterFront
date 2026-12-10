"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/useAuthStore";
import { navigateAfterAuth } from "@/lib/afterAuth";
import { validateLoginForm } from "@/lib/validation";
import { Alert, Button, Field, Input, LoadingState } from "@/components/ui";
import { AuthCard } from "@/components/layout/AuthCard";
import { ROUTES } from "@/lib/routes";

/** Solo se permiten destinos internos para evitar redirecciones abiertas. */
const safeNext = (value: string | null) => (value && value.startsWith("/") && !value.startsWith("//") ? value : ROUTES.home);

function LoginForm() {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { login, isAuthenticated, error, loading, clearError } = useAuthStore();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isAuthenticated) navigateAfterAuth(useAuthStore.getState().user, next, router);
  }, [isAuthenticated, router, next]);

  useEffect(() => clearError, [clearError]);

  const update = (name: "email" | "password", value: string) => {
    clearError();
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = validateLoginForm(form);
    if (result.email || result.password) {
      setErrors(result);
      return;
    }
    try {
      await login(form);
    } catch {
      // El mensaje queda en el store.
    }
  };

  return (
    <AuthCard title={t("loginTitle")} subtitle={t("loginSubtitle")}>
      {error ? <Alert tone="error" className="mb-5">{error}</Alert> : null}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label={t("email")} error={errors.email && tv(errors.email)} required>
          {(p) => (
            <Input
              id={p.id}
              aria-describedby={p.describedBy}
              invalid={p.invalid}
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder={t("emailPlaceholder")}
            />
          )}
        </Field>
        <Field label={t("password")} error={errors.password && tv(errors.password)} required>
          {(p) => (
            <Input
              id={p.id}
              aria-describedby={p.describedBy}
              invalid={p.invalid}
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" size="lg" loading={loading} loadingText={t("loggingIn")} className="mt-2 w-full">
          {t("loginTitle")}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">
        {t("noAccount")}{" "}
        <Link href="/register" className="font-semibold text-moss-700 underline-offset-2 hover:underline">
          {t("createOne")}
        </Link>
      </p>
    </AuthCard>
  );
}


export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <LoginForm />
    </Suspense>
  );
}
