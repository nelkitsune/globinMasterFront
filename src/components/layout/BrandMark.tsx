/** Emblema de Goblin Master: un d20 visto de frente, en trazo. */
export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M16 2.5 28 9.5v13L16 29.5 4 22.5v-13L16 2.5Z" fill="currentColor" opacity="0.12" />
      <path
        d="M16 2.5 28 9.5v13L16 29.5 4 22.5v-13L16 2.5ZM16 2.5 9.5 13h13L16 2.5ZM9.5 13 4 22.5M22.5 13 28 22.5M9.5 13 16 29.5 22.5 13M4 9.5l5.5 3.5M28 9.5 22.5 13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
