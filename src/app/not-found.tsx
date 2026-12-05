import { getTranslations } from "next-intl/server";
import { ButtonLink, EmptyState } from "@/components/ui";

export default async function NotFound() {
  const t = await getTranslations("pages.notFound");
  return (
    <EmptyState
      icon="dice"
      title={t("title")}
      description={t("description")}
      action={<ButtonLink href="/">{t("home")}</ButtonLink>}
      className="my-12"
    />
  );
}
