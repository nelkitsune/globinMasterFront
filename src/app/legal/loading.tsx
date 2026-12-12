import { LoadingState } from "@/components/ui";

/** Límite de carga propio de /legal: hace falta para navegar de un documento a otro (ver layout.tsx). */
export default function LegalLoading() {
  return <LoadingState />;
}
