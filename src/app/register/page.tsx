"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { validateRegisterForm } from "@/lib/validation";
import { getFieldErrors } from "@/lib/errors";
import { Alert, Button, Field, Input } from "@/components/ui";
import { AuthCard } from "@/components/layout/AuthCard";

type FormKey = "username" | "email" | "password" | "confirmPassword";

const FIELDS: Array<{ key: FormKey; label: string; type: string; autoComplete: string; hint?: string }> = [
  { key: "username", label: "Nombre de usuario", type: "text", autoComplete: "username", hint: "Es el nombre que verán tus jugadores." },
  { key: "email", label: "Email", type: "email", autoComplete: "email" },
  { key: "password", label: "Contraseña", type: "password", autoComplete: "new-password", hint: "Mínimo 8 caracteres, con mayúsculas, minúsculas y números." },
  { key: "confirmPassword", label: "Repetir contraseña", type: "password", autoComplete: "new-password" },
];

export default function RegisterPage() {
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
    <AuthCard title="Crear cuenta" subtitle="Organizá tus campañas y guardá tu contenido casero.">
      {error ? <Alert tone="error" className="mb-5">{error}</Alert> : null}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {FIELDS.map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint} error={errors[f.key]} required>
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
        <Button type="submit" size="lg" loading={loading} loadingText="Creando cuenta…" className="mt-2 w-full">
          Crear cuenta
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">
        ¿Ya tenés cuenta?{" "}
        <Link href="/login" className="font-semibold text-moss-700 underline-offset-2 hover:underline">
          Iniciá sesión
        </Link>
      </p>
    </AuthCard>
  );
}
