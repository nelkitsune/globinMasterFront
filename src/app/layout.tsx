import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Script from "next/script";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import AuthHydration from "@/components/AuthHydration";
import { AppShell } from "@/components/layout/AppShell";
import { Toaster } from "@/components/ui";
import { ADSENSE_SCRIPT, adsClient } from "@/lib/ads/config";

const alegreya = Alegreya({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-alegreya",
  display: "swap",
});

const alegreyaSans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-alegreya-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: { default: "Goblin Master", template: "%s · Goblin Master" },
    description: t("description"),
    // Verificación del sitio en AdSense (solo con los anuncios activos).
    ...(adsClient() ? { other: { "google-adsense-account": adsClient() } } : {}),
  };
}

export const viewport: Viewport = {
  themeColor: "#5b6e1f",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const client = adsClient();
  // El nonce de la CSP (middleware): el script de AdSense tiene que llevarlo para poder correr.
  const nonce = client ? ((await headers()).get("x-nonce") ?? undefined) : undefined;
  return (
    <html lang={locale} className={`${alegreya.variable} ${alegreyaSans.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
        <AuthHydration />
        <AppShell nav={<NavBar />} footer={<Footer />}>
          {children}
        </AppShell>
        <Toaster />
        </NextIntlClientProvider>
        {/*
          Google AdSense: verifica el sitio, muestra el mensaje de consentimiento (EEE, Reino Unido y
          Suiza) y llena los bloques de AdSlot. En todas las páginas; los anuncios automáticos van
          apagados en el panel, así que solo aparecen anuncios en los AdSlot.
        */}
        {client ? (
          <Script
            id="adsbygoogle-js"
            async
            strategy="afterInteractive"
            src={`${ADSENSE_SCRIPT}?client=${client}`}
            crossOrigin="anonymous"
            nonce={nonce}
          />
        ) : null}
      </body>
    </html>
  );
}
