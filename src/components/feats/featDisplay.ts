import type { FeatType, PrereqUI } from "@/api/featsApi";

export const FEAT_TYPE_LABELS: Record<FeatType, string> = {
  ARTISTICAS: "Artísticas",
  COOPERATIVAS: "Cooperativas",
  AGALLAS: "Agallas",
  COMBATE: "Combate",
  ESTILO: "Estilo",
  CREACION_DE_OBJETOS: "Creación de objetos",
  CRITICO: "Crítico",
  METAMAGICAS: "Metamágicas",
  RACIAL: "Racial",
};

export const FEAT_TYPES = Object.keys(FEAT_TYPE_LABELS) as FeatType[];

export const featTypeLabel = (tipo: string) => FEAT_TYPE_LABELS[tipo as FeatType] ?? tipo;

const ABILITY_LABELS: Record<string, string> = {
  STR: "Fue", DEX: "Des", CON: "Con", INT: "Int", WIS: "Sab", CHA: "Car",
  FUE: "Fue", DES: "Des", SAB: "Sab", CAR: "Car",
};

/** Texto legible de un prerrequisito ("Fue 13", "Ataque base +1", "Soltura con un arma"). */
export function prereqLabel(p: PrereqUI): string {
  const tipo = String(p.tipo ?? "").toUpperCase();
  const valor = p.valor ?? "";
  switch (tipo) {
    case "ABILITY_SCORE":
      return `${ABILITY_LABELS[String(p.atributo ?? "").toUpperCase()] ?? p.atributo ?? "Característica"} ${valor}`.trim();
    case "BAB":
      return `Ataque base +${valor}`;
    case "CHAR_LEVEL":
      return `Nivel de personaje ${valor}`;
    case "CLASS_LEVEL":
      return `${p.nombre ?? "Clase"} de nivel ${valor}`.trim();
    case "CASTER_LEVEL":
      return `Nivel de lanzador ${valor}`;
    case "SKILL_RANKS":
      return `${p.nombre ?? "Habilidad"} ${valor} rangos`.trim();
    case "FEAT":
      return p.nombre ?? (p.featId ? `Dote n.º ${p.featId}` : "Dote");
    case "CAN_CAST":
      return p.nombre ? `Poder lanzar ${p.nombre}` : "Poder lanzar conjuros";
    default:
      return p.nombre ?? tipo;
  }
}
