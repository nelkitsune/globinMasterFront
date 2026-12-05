import type { ReactElement, ReactNode } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import es from "../../messages/es.json";
import en from "../../messages/en.json";

/**
 * Renderiza con el provider de next-intl, igual que el layout de la app. Va como `wrapper`, así
 * `rerender` lo conserva.
 */
export function renderWithIntl(ui: ReactElement, { locale = "es", ...options }: RenderOptions & { locale?: "es" | "en" } = {}) {
  const messages = locale === "es" ? es : en;
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="America/Argentina/Buenos_Aires">
      {children}
    </NextIntlClientProvider>
  );
  return render(ui, { wrapper: Wrapper, ...options });
}
