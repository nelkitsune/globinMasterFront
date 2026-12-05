import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { GestorIniciativa } from "@/components/initiative/GestorIniciativa";

export const metadata: Metadata = { title: "Gestor de iniciativa" };

export default function IniciativaPage() {
  return (
    <>
      <PageHeader
        title="Gestor de iniciativa"
        description="Ordená el combate, seguí los turnos y llevá los puntos de golpe. No necesita cuenta."
      />
      <GestorIniciativa />
    </>
  );
}
