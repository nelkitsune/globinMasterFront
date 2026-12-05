import Link from "next/link";
import { ButtonLink, Icon, type IconName } from "@/components/ui";

const SAMPLE_ORDER = [
  { name: "Seelah", detail: "Paladina · PJ", init: 21, hp: "34 / 38" },
  { name: "Jefe goblin", detail: "PNJ", init: 17, hp: "12 / 15", active: true },
  { name: "Ezren", detail: "Mago · PJ", init: 14, hp: "19 / 22" },
  { name: "Goblin arquero", detail: "PNJ", init: 9, hp: "6 / 6" },
];

const TOOLS: Array<{ href: string; title: string; text: string; icon: IconName; auth?: boolean }> = [
  {
    href: "/iniciativa",
    title: "Gestor de iniciativa",
    text: "Ordená a jugadores y criaturas, avanzá turnos y llevá los puntos de golpe sin papel.",
    icon: "swords",
  },
  {
    href: "/conjuros",
    title: "Conjuros",
    text: "Consultá conjuros por clase y nivel, con componentes, alcance y salvación.",
    icon: "sparkles",
  },
  {
    href: "/dotes",
    title: "Dotes",
    text: "Buscá dotes por nombre o tipo y revisá sus prerrequisitos antes de elegir.",
    icon: "shield",
  },
  {
    href: "/reglas",
    title: "Reglas",
    text: "Encontrá rápido la regla que se discute en la mesa, con su referencia al libro.",
    icon: "book",
  },
  {
    href: "/campanas",
    title: "Campañas",
    text: "Invitá a tus jugadores con un código, administrá personajes y registrá la experiencia.",
    icon: "flag",
    auth: true,
  },
  {
    href: "/reglas-caseras",
    title: "Contenido casero",
    text: "Creá reglas, conjuros y dotes propios y habilitalos en las campañas que elijas.",
    icon: "scroll",
    auth: true,
  },
];

function InitiativePreview() {
  return (
    <figure className="rounded-[var(--radius-dialog)] border border-line bg-paper p-2 shadow-[var(--shadow-float)]">
      <div className="flex items-center justify-between px-3 pb-2 pt-2">
        <p className="font-display text-lg font-bold">Ronda 3</p>
        <p className="text-sm text-ink-faint">Emboscada en el puente</p>
      </div>
      <ol className="flex flex-col gap-1">
        {SAMPLE_ORDER.map((row) => (
          <li
            key={row.name}
            aria-current={row.active ? "step" : undefined}
            className={
              row.active
                ? "flex items-center gap-3 rounded-[var(--radius-card)] border border-brass/50 bg-brass-soft px-3 py-2.5"
                : "flex items-center gap-3 rounded-[var(--radius-card)] px-3 py-2.5"
            }
          >
            <span
              className={
                row.active
                  ? "tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brass font-bold text-vellum"
                  : "tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-parchment font-bold text-ink-soft"
              }
            >
              {row.init}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{row.name}</span>
              <span className="block text-sm text-ink-faint">{row.detail}</span>
            </span>
            <span className="tabular flex items-center gap-1.5 text-sm text-ink-soft">
              <Icon name="heart" size={14} className="text-blood" />
              {row.hp}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="sr-only">Ejemplo del gestor de iniciativa con el turno del jefe goblin activo.</figcaption>
    </figure>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
            Tu mesa de Pathfinder, en orden.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-soft sm:text-xl">
            Goblin Master reúne lo que el director de juego necesita durante la partida: el orden de combate,
            las reglas, los conjuros y las dotes, y las campañas con sus jugadores.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/iniciativa" size="lg" icon="swords">
              Abrir gestor de iniciativa
            </ButtonLink>
            <ButtonLink href="/register" size="lg" variant="secondary">
              Crear cuenta
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-ink-faint">
            El gestor de iniciativa y las consultas funcionan sin cuenta. Para campañas y contenido casero, registrate.
          </p>
        </div>
        <InitiativePreview />
      </section>

      <section aria-labelledby="herramientas">
        <h2 id="herramientas" className="text-3xl font-bold">
          Herramientas
        </h2>
        <ul className="mt-6 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.href} className="bg-paper">
              <Link href={tool.href} className="group flex h-full flex-col gap-3 p-6 transition-colors hover:bg-vellum">
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-moss-50 text-moss-700">
                    <Icon name={tool.icon} size={20} />
                  </span>
                  <span className="font-display text-xl font-bold group-hover:text-moss-700">{tool.title}</span>
                </span>
                <span className="text-ink-soft">{tool.text}</span>
                {tool.auth ? <span className="mt-auto text-sm text-ink-faint">Requiere cuenta</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
