import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SharedCraft } from "@/components/crafting/standalone/SharedCraft";

/** Un cálculo compartido por enlace: no se indexa (el contenido depende del fragmento de cada enlace). */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("crafting.standalone.shared");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default function Page() {
  return <SharedCraft />;
}
