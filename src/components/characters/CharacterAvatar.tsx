import { AppImage } from "@/components/ui/AppImage";

/** Resumen "Elfa · Maga · nivel 5" de la ficha. */
export function characterSummary(c: { race?: string | null; characterClass?: string | null; level?: number | null }, levelLabel: (n: number) => string) {
  return [c.race, c.characterClass, c.level != null ? levelLabel(c.level) : null].filter(Boolean).join(" · ");
}

export function CharacterAvatar({ name, imageUrl, size = 44 }: { name: string; imageUrl?: string | null; size?: number }) {
  const initial = <Initial name={name} size={size} />;
  return imageUrl ? (
    <AppImage
      src={imageUrl}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-line object-cover"
      style={{ width: size, height: size }}
      fallback={initial}
    />
  ) : (
    initial
  );
}

function Initial({ name, size }: { name: string; size: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full border border-line bg-parchment font-display font-bold text-moss-800"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
