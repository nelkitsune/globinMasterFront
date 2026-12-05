import { ButtonLink, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState
      icon="dice"
      title="Esta página no existe"
      description="Puede que el enlace esté mal escrito o que el contenido haya sido eliminado."
      action={<ButtonLink href="/">Volver al inicio</ButtonLink>}
      className="my-12"
    />
  );
}
