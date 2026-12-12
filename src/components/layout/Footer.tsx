import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { adsEnabled } from "@/lib/ads/config";
import { ROUTES } from "@/lib/routes";
import { PrivacyChoicesButton } from "@/components/ads/PrivacyChoicesButton";
import { BrandMark } from "./BrandMark";

/** Accesos del pie, en el mismo orden que la barra principal. Los textos salen de nav.<clave>. */
const FOOTER_LINKS = [
  [ROUTES.campaigns, "myCampaigns"],
  [ROUTES.tools.initiative, "initiativeTool"],
  [ROUTES.tools.index, "tools"],
  [ROUTES.library.index, "library"],
  [ROUTES.pf.rules, "rules"],
  [ROUTES.pf.feats, "feats"],
  [ROUTES.pf.spells, "spells"],
] as const;

/** Enlaces legales del pie. Los nombres salen de legal.docs.<slug>.name. */
const LEGAL_LINKS = ["terminos", "privacidad", "cookies", "propiedad-intelectual", "licencias", "normas-comunidad"] as const;

export default async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const legal = await getTranslations("legal");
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
            {FOOTER_LINKS.map(([href, key]) => (
              <li key={href}><Link className="hover:text-moss-700" href={href}>{nav(key)}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-ink-faint sm:px-6">
          <nav aria-label={legal("footer.navLabel")}>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 font-semibold text-ink-soft">
              {LEGAL_LINKS.map((doc) => (
                <li key={doc}>
                  <Link className="hover:text-moss-700" href={`/legal/${doc}`}>{legal(`docs.${doc}.name`)}</Link>
                </li>
              ))}
              <li><Link className="hover:text-moss-700" href={ROUTES.about}>{legal("footer.about")}</Link></li>
              <li><Link className="hover:text-moss-700" href="/legal/terminos#contacto">{legal("footer.contact")}</Link></li>
              {adsEnabled() ? (
                <li><PrivacyChoicesButton className="font-semibold hover:text-moss-700" label={legal("footer.privacyChoices")} /></li>
              ) : null}
            </ul>
          </nav>
          {/*
            Aviso que exige la Community Use Policy de Paizo (versión del 22/08/2024), textual y en
            inglés. No lo traduzcas ni lo acortes: ver content/legal/es/propiedad-intelectual.md.
          */}
          <p lang="en" className="max-w-4xl text-xs leading-relaxed">
            Goblin Master uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo&apos;s Community Use
            Policy (paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access
            this content. Goblin Master is not published, endorsed, or specifically approved by Paizo. For more
            information about Paizo Inc. and Paizo products, visit paizo.com.
          </p>
        </div>
      </div>
    </footer>
  );
}
