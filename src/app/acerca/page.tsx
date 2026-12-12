import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui";
import { ROUTES } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("about");
  return { title: t("title"), description: t("intro") };
}

function link(href: string) {
  return function InlineLink(chunks: React.ReactNode) {
    return (
      <Link href={href} className="font-semibold text-moss-700 underline hover:text-moss-900">
        {chunks}
      </Link>
    );
  };
}

/** Qué es Goblin Master, de dónde sale el contenido y cómo se financia. */
export default async function AboutPage() {
  const t = await getTranslations("about");
  const sections = [
    { id: "que-ofrece", title: t("offerTitle"), body: <ul className="list-disc space-y-1 pl-5">{(["library", "tools", "campaigns"] as const).map((k) => <li key={k}>{t(`offer.${k}`)}</li>)}</ul> },
    { id: "contenido", title: t("contentTitle"), body: <p>{t.rich("contentBody", { licenses: link("/legal/licencias") })}</p> },
    { id: "no-oficial", title: t("unofficialTitle"), body: <p>{t.rich("unofficialBody", { ip: link("/legal/propiedad-intelectual") })}</p> },
    { id: "financiacion", title: t("fundingTitle"), body: <p>{t.rich("fundingBody", { privacy: link("/legal/privacidad"), cookies: link("/legal/cookies") })}</p> },
    { id: "contacto", title: t("contactTitle"), body: <p>{t.rich("contactBody", { contact: link("/legal/terminos#contacto") })}</p> },
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title={t("title")} description={t("intro")} />
      <div className="flex flex-col gap-8 text-ink-soft">
        {sections.map((s) => (
          <section key={s.id} aria-labelledby={`acerca-${s.id}`}>
            <h2 id={`acerca-${s.id}`} className="mb-2 text-xl font-semibold text-ink">{s.title}</h2>
            {s.body}
          </section>
        ))}
        <p>
          <Link href={ROUTES.library.pathfinder} className="font-semibold text-moss-700 underline hover:text-moss-900">
            {t("cta")}
          </Link>
        </p>
      </div>
    </div>
  );
}
