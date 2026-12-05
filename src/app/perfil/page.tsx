"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ACCEPTED_IMAGE_TYPES, uploadMyAvatar } from "@/api/imageUpload";
import { getCurrentUserFull, updateMyProfile } from "@/api/profileApi";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { fromProfileDto } from "@/types/user";
import { useAuthStore } from "@/store/useAuthStore";
import { Badge, Button, Card, DataItem, Field, Icon, Input, PageHeader, Section, Skeleton, toast } from "@/components/ui";

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex items-center gap-2">
      <code className="tabular rounded bg-parchment px-2 py-0.5 text-sm">{code}</code>
      <button
        type="button"
        className="text-sm font-semibold text-moss-700 hover:text-moss-900"
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? "Copiado" : "Copiar"}
      </button>
    </span>
  );
}

function ProfileContent() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [synced, setSynced] = useState(false);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Trae el perfil completo (biografía, código) una vez por visita.
  useEffect(() => {
    let cancelled = false;
    getCurrentUserFull()
      .then((dto) => {
        if (cancelled) return;
        const current = useAuthStore.getState().user;
        setUser({ ...current, ...fromProfileDto(dto) });
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setSynced(true));
    return () => {
      cancelled = true;
    };
  }, [setUser]);

  if (!user) return null;

  const startEdit = () => {
    setUsername(user.username);
    setUsernameError(null);
    setEditing(true);
  };

  const onSave = async (e: FormEvent) => {
    e.preventDefault();
    const clean = username.trim();
    if (clean.length < 3 || clean.length > 50) {
      setUsernameError("Usá entre 3 y 50 caracteres.");
      return;
    }
    setSaving(true);
    try {
      const dto = await updateMyProfile({ username: clean });
      setUser({ ...user, ...fromProfileDto(dto) });
      setEditing(false);
      toast.success("Perfil actualizado.");
    } catch (err) {
      setUsernameError(getFieldErrors(err).username ?? getErrorMessage(err, "No se pudo guardar el perfil."));
    } finally {
      setSaving(false);
    }
  };

  const onAvatarSelected = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { avatarUrl } = await uploadMyAvatar(file);
      setUser({ ...user, avatar_url: avatarUrl });
      toast.success("Foto de perfil actualizada.");
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo subir la foto."));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <PageHeader title="Mi perfil" description="Tus datos de cuenta y cómo te ven los demás jugadores." />

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Card className="flex flex-col items-center gap-4 p-6 text-center">
          <div className="relative">
            {user.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar_url} alt="" className="h-32 w-32 rounded-full border border-line object-cover" />
            ) : (
              <span className="flex h-32 w-32 items-center justify-center rounded-full bg-moss-600 font-display text-5xl font-bold text-vellum">
                {user.username.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-2xl font-bold">{user.username}</p>
            <p className="truncate text-ink-faint">{user.email}</p>
          </div>
          {user.role === "ADMIN" ? <Badge tone="brass">Administrador</Badge> : null}
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => onAvatarSelected(e.target.files?.[0])}
          />
          <Button variant="secondary" icon="image" loading={uploading} loadingText="Subiendo…" onClick={() => fileRef.current?.click()}>
            Cambiar foto
          </Button>
          <p className="text-xs text-ink-faint">JPG, PNG o WebP, hasta 5 MB.</p>
        </Card>

        <div className="flex flex-col gap-6">
          <Section
            title="Datos de la cuenta"
            actions={!editing ? <Button variant="secondary" size="sm" icon="edit" onClick={startEdit}>Editar</Button> : null}
          >
            {editing ? (
              <form onSubmit={onSave} className="flex flex-col gap-4" noValidate>
                <Field label="Nombre de usuario" error={usernameError} required>
                  {(p) => (
                    <Input
                      id={p.id}
                      aria-describedby={p.describedBy}
                      invalid={p.invalid}
                      value={username}
                      autoFocus
                      maxLength={50}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        setUsernameError(null);
                      }}
                    />
                  )}
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" loading={saving} loadingText="Guardando…">Guardar cambios</Button>
                  <Button variant="ghost" onClick={() => setEditing(false)} disabled={saving}>Cancelar</Button>
                </div>
              </form>
            ) : (
              <dl className="grid gap-5 sm:grid-cols-2">
                <DataItem label="Nombre de usuario">{user.username}</DataItem>
                <DataItem label="Email">{user.email}</DataItem>
                <DataItem label="Código de jugador">
                  {user.user_code ? <CopyCode code={user.user_code} /> : synced ? "—" : <Skeleton className="h-6 w-32" />}
                </DataItem>
                <DataItem label="Rol">{user.role === "ADMIN" ? "Administrador" : "Jugador"}</DataItem>
              </dl>
            )}
          </Section>

          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-moss-50 text-moss-700">
                <Icon name="scroll" size={20} />
              </span>
              <div>
                <h2 className="text-xl font-semibold">Contenido casero</h2>
                <p className="text-ink-soft">Tus reglas, dotes y conjuros propios ahora están en una sola pantalla.</p>
              </div>
            </div>
            <Link
              href="/reglas-caseras"
              className="shrink-0 font-semibold text-moss-700 underline-offset-2 hover:underline"
            >
              Ir a contenido casero
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function PerfilPage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}
