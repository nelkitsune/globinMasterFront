"use client";

import { Button, ButtonLink, EmptyState } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EmptyState
      icon="alert"
      title="Algo salió mal al mostrar esta página"
      description="Probá de nuevo. Si el problema sigue, volvé al inicio."
      className="my-12"
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={reset} icon="refresh">Reintentar</Button>
          <ButtonLink href="/" variant="secondary">Ir al inicio</ButtonLink>
        </div>
      }
    />
  );
}
