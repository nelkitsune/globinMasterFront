import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Alert } from "@/components/ui";
import { LEGAL_DOCS, isLegalDoc, readLegalDoc } from "@/lib/legalDocs";
import { parseLegalMarkdown } from "@/lib/legalMarkdown";
import { metaDescription } from "@/lib/serverApi";

export const dynamicParams = false;
export const generateStaticParams = () => LEGAL_DOCS.map((doc) => ({ doc }));

const load = cache(async (doc: string) => {
  if (!isLegalDoc(doc)) return undefined;
  const source = await readLegalDoc(doc);
  const t = await getTranslations("legal");
  return { source, parsed: parseLegalMarkdown(source, { verbatim: t("verbatimLabel"), review: t("reviewLabel") }) };
});

type Props = { params: Promise<{ doc: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).doc);
  // Los slugs desconocidos ya los corta el middleware con un 404 (ver src/middleware.ts).
  if (!data) notFound();
  const firstParagraph = data.source.split("\n").find((l) => l.trim() && !/^[#>|\-*\d]/.test(l.trim())) ?? "";
  return { title: data.parsed.title, description: metaDescription(firstParagraph.replace(/[*`[\]]/g, "")) };
}

export default async function LegalDocPage({ params }: Props) {
  const data = await load((await params).doc);
  if (!data) notFound();
  const t = await getTranslations("legal");
  const locale = await getLocale();
  const { parsed } = data;
  const sections = parsed.headings.filter((h) => h.level === 2);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {locale !== "es" ? <Alert tone="info" className="mb-6">{t("onlySpanish")}</Alert> : null}
      {parsed.hasPlaceholders ? <Alert tone="warning" className="mb-6">{t("draft")}</Alert> : null}
      <article lang="es" className="legal-prose">
        <h1>{parsed.title}</h1>
        {sections.length > 3 ? (
          <nav aria-label={t("contents")} className="legal-toc">
            <p className="legal-toc-title">{t("contents")}</p>
            <ol>
              {sections.map((h) => (
                <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>
              ))}
            </ol>
          </nav>
        ) : null}
        {parsed.body}
      </article>
    </div>
  );
}
