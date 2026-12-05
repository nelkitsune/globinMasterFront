"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui";

/**
 * Copia un texto al portapapeles y marca `copied` durante dos segundos.
 * Si el navegador no lo permite (por ejemplo, fuera de HTTPS), avisa con un toast.
 */
export function useCopyToClipboard() {
  const t = useTranslations("campaigns");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return { copied, copy };
}
