import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import AuthHydration from "@/components/AuthHydration";
import { AppShell } from "@/components/layout/AppShell";
import { Toaster } from "@/components/ui";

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
  };
}

export const viewport: Viewport = {
  themeColor: "#5b6e1f",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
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
      </body>
    </html>
  );
}
