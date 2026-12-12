/**
 * Rutas internas de la aplicación. Todo link interno sale de acá: así, mover una sección o sumar
 * un sistema de rol nuevo a la biblioteca se hace en un solo lugar.
 */

export type CampaignTab = "personajes" | "tesoreria" | "experiencia" | "contenido" | "jugadores";

const PF = "/biblioteca/pathfinder";

/** Algunos DTOs traen el id opcional; el link se arma igual que antes (con el valor tal cual). */
type Id = number | string | undefined;

/** Herramientas que se pueden abrir en una ventana flotante o independiente. */
export type ToolId = "initiative" | "dice";

/** ?campana= solo da contexto: los permisos los valida el backend en cada petición. */
const withCampaign = (path: string, campaignId?: number | null) => (campaignId ? `${path}?campana=${campaignId}` : path);

export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  profile: "/perfil",
  admin: "/admin",
  /** Qué es Goblin Master, de dónde sale el contenido y cómo se financia. */
  about: "/acerca",
  campaigns: "/campanas",
  campaign: (id: Id, tab?: CampaignTab) => `/campanas/${id}${tab ? `?tab=${tab}` : ""}`,
  /** Ficha de un personaje vista desde una campaña (lo que se ve depende de la campaña). */
  campaignCharacter: (campaignId: Id, characterId: Id) => `/campanas/${campaignId}/personajes/${characterId}`,
  /** Un monedero de la tesorería de la campaña (el de un personaje o un fondo compartido). */
  campaignWallet: (campaignId: Id, walletId: Id) => `/campanas/${campaignId}/tesoreria/${walletId}`,
  tools: {
    index: "/herramientas",
    initiative: "/herramientas/iniciativa",
    dice: "/herramientas/tiradas",
    /** La herramienta en la página, opcionalmente con el contexto de una campaña. */
    page: (tool: ToolId, campaignId?: number | null) =>
      withCampaign(tool === "initiative" ? "/herramientas/iniciativa" : "/herramientas/tiradas", campaignId),
  },
  /** Ventanas independientes del navegador: la herramienta sola, sin barra ni pie. */
  window: (tool: ToolId, campaignId?: number | null) =>
    withCampaign(tool === "initiative" ? "/ventana/iniciativa" : "/ventana/tiradas", campaignId),
  library: {
    index: "/biblioteca",
    pathfinder: PF,
    dnd: "/biblioteca/dnd",
    others: "/biblioteca/otros-sistemas",
    homebrew: "/biblioteca/contenido-casero",
  },
  pf: {
    spells: `${PF}/conjuros`,
    spell: (id: Id) => `${PF}/conjuros/${id}`,
    spellClass: (id: Id) => `${PF}/conjuros/clase/${id}`,
    feats: `${PF}/dotes`,
    feat: (id: Id) => `${PF}/dotes/${id}`,
    rules: `${PF}/reglas`,
    rule: (id: Id) => `${PF}/reglas/${id}`,
  },
} as const;

/** Prefijos que exigen sesión (los usa el middleware). */
export const PRIVATE_PREFIXES = [ROUTES.campaigns, ROUTES.profile, ROUTES.library.homebrew, ROUTES.admin];

/**
 * Rutas viejas → nuevas (redirecciones permanentes en next.config.ts). Cada destino es final:
 * ninguna redirección apunta a otra fuente de esta lista.
 */
export const LEGACY_ROUTES: Array<[string, string]> = [
  // Etapa 1 de la reforma (2026-12): biblioteca y herramientas pasan a ser secciones.
  ["/iniciativa", ROUTES.tools.initiative],
  ["/conjuros", ROUTES.pf.spells],
  ["/conjuros/clase/:id", `${PF}/conjuros/clase/:id`],
  ["/conjuros/:id", `${PF}/conjuros/:id`],
  ["/dotes", ROUTES.pf.feats],
  ["/dotes/:id", `${PF}/dotes/:id`],
  ["/reglas", ROUTES.pf.rules],
  ["/reglas/:id", `${PF}/reglas/:id`],
  ["/reglas-caseras", ROUTES.library.homebrew],
  // Rutas del front anterior.
  ["/campaing", ROUTES.campaigns],
  ["/campaing/:id", "/campanas/:id"],
  ["/gestorDeIniciativa", ROUTES.tools.initiative],
  ["/miPerfil", ROUTES.profile],
  ["/homerules/rules", ROUTES.library.homebrew],
  ["/spells", ROUTES.pf.spells],
  ["/spells/class/:id", `${PF}/conjuros/clase/:id`],
  ["/spells/:id", `${PF}/conjuros/:id`],
  ["/feats", ROUTES.pf.feats],
  ["/feats/:id", `${PF}/dotes/:id`],
  ["/rules", ROUTES.pf.rules],
  ["/rules/:id", `${PF}/reglas/:id`],
  ["/dashboard", ROUTES.home],
  ["/admin/feats", ROUTES.admin],
  ["/admin/rules", ROUTES.admin],
  ["/admin/spells", ROUTES.admin],
];
