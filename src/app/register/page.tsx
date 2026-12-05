"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/useAuthStore";
import { validateRegisterForm } from "@/lib/validation";
import { getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, Input } from "@/components/ui";
import { AuthCard } from "@/components/layout/AuthCard";

type FormKey = "username" | "email" | "password" | "confirmPassword";

/** Los textos de cada campo están en auth.fields.<key> (label y, si hay, hint). */
const FIELDS: Array<{ key: FormKey; type: string; autoComplete: string; hint?: boolean }> = [
  { key: "username", type: "text", autoComplete: "username", hint: true },
  { key: "email", type: "email", autoComplete: "email" },
  { key: "password", type: "password", autoComplete: "new-password", hint: true },
  { key: "confirmPassword", type: "password", autoComplete: "new-password" },
];

export default function RegisterPage() {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  // Los errores locales son claves de "validation"; los del backend ya vienen traducidos.
  const message = (value?: string) => (value && tv.has(value) ? tv(value) : value);
  const router = useRouter();
  const { register, isAuthenticated, error, loading, clearError } = useAuthStore();
  const [form, setForm] = useState<Record<FormKey, string>>({ username: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Partial<Record<FormKey, string>>>({});

  useEffect(() => {
    if (isAuthenticated) router.replace("/campanas");
  }, [isAuthenticated, router]);

  useEffect(() => clearError, [clearError]);

  const update = (key: FormKey, value: string) => {
    clearError();
    setErrors((prev) => ({ ...prev, [key]: "" }));
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = validateRegisterForm(form);
    if (Object.values(result).some(Boolean)) {
      setErrors(result);
      return;
    }
    try {
      await register({ username: form.username, email: form.email, password: form.password });
    } catch (err) {
      setErrors(getFieldErrors(err) as Partial<Record<FormKey, string>>);
    }
  };

  return (
    <AuthCard title={t("registerTitle")} subtitle={t("registerSubtitle")}>
      {error ? <Alert tone="error" className="mb-5">{error}</Alert> : null}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {FIELDS.map((f) => (
          <Field key={f.key} label={t(`fields.${f.key}.label`)} hint={f.hint ? t(`fields.${f.key}.hint`) : undefined} error={message(errors[f.key])} required>
            {(p) => (
              <Input
                id={p.id}
                aria-describedby={p.describedBy}
                invalid={p.invalid}
                type={f.type}
                autoComplete={f.autoComplete}
                value={form[f.key]}
                onChange={(e) => update(f.key, e.target.value)}
              />
            )}
          </Field>
        ))}
        <Button type="submit" size="lg" loading={loading} loadingText={t("registering")} className="mt-2 w-full">
          {t("registerTitle")}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-moss-700 underline-offset-2 hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </AuthCard>
  );
}
