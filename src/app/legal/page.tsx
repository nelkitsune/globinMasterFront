import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui";
import { LEGAL_DOCS } from "@/lib/legalDocs";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");
  return { title: t("title") };
}

export default async function LegalIndexPage() {
  const t = await getTranslations("legal");
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title={t("title")} description={t("intro")} />
      <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-vellum">
        {LEGAL_DOCS.map((doc) => (
          <li key={doc}>
            <Link href={`/legal/${doc}`} className="block px-4 py-3 hover:bg-parchment">
              <span className="font-semibold text-ink">{t(`docs.${doc}.name`)}</span>
              <span className="block text-sm text-ink-soft">{t(`docs.${doc}.summary`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
