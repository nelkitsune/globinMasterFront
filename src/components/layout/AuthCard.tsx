import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import { BrandMark } from "./BrandMark";

/** Marco común de las pantallas de inicio de sesión y registro. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md py-4 sm:py-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <BrandMark size={40} className="text-moss-700" />
        <h1 className="mt-4 text-3xl font-bold">{title}</h1>
        <p className="mt-1.5 text-ink-soft">{subtitle}</p>
      </div>
      <Card className="p-6 sm:p-8">{children}</Card>
    </div>
  );
}
