"use client";

import { useTranslations } from "next-intl";
import { Button, ButtonLink, EmptyState } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("pages.error");
  return (
    <EmptyState
      icon="alert"
      title={t("title")}
      description={t("description")}
      className="my-12"
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={reset} icon="refresh">{t("retry")}</Button>
          <ButtonLink href="/" variant="secondary">{t("home")}</ButtonLink>
        </div>
      }
    />
  );
}
