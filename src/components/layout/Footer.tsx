import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BrandMark } from "./BrandMark";

export default async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  return (
    <footer className="mt-16 border-t border-line bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5 text-moss-700">
          <BrandMark size={24} />
          <div>
            <p className="font-display text-lg font-bold text-ink">Goblin Master</p>
            <p className="text-sm text-ink-faint">{t("tagline")}</p>
          </div>
        </div>
        <nav aria-label={t("navLabel")}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-soft">
            <li><Link className="hover:text-moss-700" href="/iniciativa">{nav("initiative")}</Link></li>
            <li><Link className="hover:text-moss-700" href="/conjuros">{nav("spells")}</Link></li>
            <li><Link className="hover:text-moss-700" href="/dotes">{nav("feats")}</Link></li>
            <li><Link className="hover:text-moss-700" href="/reglas">{nav("rules")}</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
