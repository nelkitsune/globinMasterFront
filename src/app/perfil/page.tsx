"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import ProtectedRoute from "@/components/ProtectedRoute";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { DeleteAccountCard } from "@/components/profile/DeleteAccountCard";
import { ACCEPTED_IMAGE_TYPES, uploadMyAvatar } from "@/api/imageUpload";
import { getCurrentUserFull, updateMyProfile } from "@/api/profileApi";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { fromProfileDto } from "@/types/user";
import { useAuthStore } from "@/store/useAuthStore";
import { AppImage, Badge, Button, Card, DataItem, Field, Icon, Input, PageHeader, Section, Skeleton, UploadProgress, toast } from "@/components/ui";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { ROUTES } from "@/lib/routes";

function AvatarInitial({ name }: { name: string }) {
  return (
    <span className="flex h-32 w-32 items-center justify-center rounded-full bg-moss-600 font-display text-5xl font-bold text-vellum">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function CopyCode({ code }: { code: string }) {
  const t = useTranslations("campaigns");
  const { copied, copy } = useCopyToClipboard();
  return (
    <span className="inline-flex items-center gap-2">
      <code className="tabular rounded bg-parchment px-2 py-0.5 text-sm">{code}</code>
      <button
        type="button"
        className="text-sm font-semibold text-moss-700 hover:text-moss-900"
        onClick={() => copy(code)}
      >
        {copied ? t("copied") : t("copy")}
      </button>
    </span>
  );
}

function ProfileContent() {
  const t = useTranslations("profile");
  const tc = useTranslations("common");
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [synced, setSynced] = useState(false);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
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
      setUsernameError(t("usernameLength"));
      return;
    }
    setSaving(true);
    try {
      const dto = await updateMyProfile({ username: clean });
      setUser({ ...user, ...fromProfileDto(dto) });
      setEditing(false);
      toast.success(t("updated"));
    } catch (err) {
      setUsernameError(getFieldErrors(err).username ?? getErrorMessage(err, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  const onAvatarSelected = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const { avatarUrl } = await uploadMyAvatar(file, { onProgress: setProgress });
      setUser({ ...user, avatar_url: avatarUrl });
      toast.success(t("avatarUpdated"));
    } catch (err) {
      toast.error(getErrorMessage(err, t("avatarError")));
    } finally {
      setUploading(false);
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Card className="flex flex-col items-center gap-4 p-6 text-center">
          <div className="relative">
            {user.avatar_url ? (
              <AppImage
                src={user.avatar_url}
                alt=""
                width={128}
                height={128}
                priority
                className="h-32 w-32 rounded-full border border-line object-cover"
                fallback={<AvatarInitial name={user.username} />}
              />
            ) : (
              <AvatarInitial name={user.username} />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-2xl font-bold">{user.username}</p>
            <p className="truncate text-ink-faint">{user.email}</p>
          </div>
          {user.role === "ADMIN" ? <Badge tone="brass">{t("roles.ADMIN")}</Badge> : null}
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            className="sr-only"
            tabIndex={-1}
            aria-label={t("changePhoto")}
            onChange={(e) => onAvatarSelected(e.target.files?.[0])}
          />
          <Button variant="secondary" icon="image" loading={uploading} loadingText={t("uploading")} onClick={() => fileRef.current?.click()}>
            {t("changePhoto")}
          </Button>
          <UploadProgress value={progress} />
          <p className="text-xs text-ink-faint">{t("photoHint")}</p>
        </Card>

        <div className="flex flex-col gap-6">
          <Section
            title={t("account")}
            actions={!editing ? <Button variant="secondary" size="sm" icon="edit" onClick={startEdit}>{t("edit")}</Button> : null}
          >
            {editing ? (
              <form onSubmit={onSave} className="flex flex-col gap-4" noValidate>
                <Field label={t("username")} error={usernameError} required>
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
                  <Button type="submit" loading={saving} loadingText={tc("saving")}>{tc("saveChanges")}</Button>
                  <Button variant="ghost" onClick={() => setEditing(false)} disabled={saving}>{tc("cancel")}</Button>
                </div>
              </form>
            ) : (
              <dl className="grid gap-5 sm:grid-cols-2">
                <DataItem label={t("username")}>{user.username}</DataItem>
                <DataItem label={t("email")}>{user.email}</DataItem>
                <DataItem label={t("playerCode")}>
                  {user.user_code ? <CopyCode code={user.user_code} /> : synced ? "—" : <Skeleton className="h-6 w-32" />}
                </DataItem>
                <DataItem label={t("role")}>{user.role === "ADMIN" ? t("roles.ADMIN") : t("roles.USER")}</DataItem>
                <DataItem label={t("language")}><LanguageSwitcher /></DataItem>
              </dl>
            )}
          </Section>

          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-moss-50 text-moss-700">
                <Icon name="scroll" size={20} />
              </span>
              <div>
                <h2 className="text-xl font-semibold">{t("homebrewTitle")}</h2>
                <p className="text-ink-soft">{t("homebrewText")}</p>
              </div>
            </div>
            <Link
              href={ROUTES.library.homebrew}
              className="shrink-0 font-semibold text-moss-700 underline-offset-2 hover:underline"
            >
              {t("homebrewLink")}
            </Link>
          </Card>

          <DeleteAccountCard />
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
