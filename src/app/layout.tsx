import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Alegreya, Alegreya_Sans } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import AuthHydration from "@/components/AuthHydration";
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
        <NavBar />
        {/* Alto mínimo de la ventana menos el header (h-16 + borde): el footer arranca fuera de la
            vista y no salta cuando llega el contenido que se carga en el navegador (CLS). */}
        <main id="contenido" className="mx-auto min-h-[calc(100dvh-4.0625rem)] w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
        <Footer />
        <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
