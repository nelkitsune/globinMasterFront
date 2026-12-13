"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

/**
 * Barra de progreso de una subida. Con `value` null no muestra nada. Al 100 % el archivo ya
 * llegó y falta que el servicio genere las variantes: lo dice en lugar de quedarse quieta.
 */
export function UploadProgress({ value, className }: { value: number | null; className?: string }) {
  const t = useTranslations("common");
  if (value === null) return null;
  const done = value >= 100;
  const label = done ? t("processingImage") : t("uploadProgress", { percent: value });
  return (
    <div className={cn("w-full", className)}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="h-2 w-full overflow-hidden rounded-full bg-parchment"
      >
        <div
          className={cn("h-full rounded-full bg-moss-600 transition-[width] duration-200", done && "animate-pulse")}
          style={{ width: `${value}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-ink-faint" aria-live="polite">
        {label}
      </p>
    </div>
  );
}
