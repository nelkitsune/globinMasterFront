/**
 * Rutas internas de la aplicación. Todo link interno sale de acá: así, mover una sección o sumar
 * un sistema de rol nuevo a la biblioteca se hace en un solo lugar.
 */

export type CampaignTab = "personajes" | "tesoreria" | "fabricacion" | "experiencia" | "contenido" | "jugadores";

// Sin imports: next.config.ts carga este archivo y su cargador no resuelve otros módulos del proyecto.

/** Tipos de contenido del Codex y su segmento de ruta (los reexporta lib/codex/editions.ts). */
export type CodexKind = "spells" | "feats" | "rules" | CodexTypeKind;
/** Tipos de PF1 que solo tienen contenido oficial (objetos, clases, razas…: V71; habilidades: V76). */
export type CodexTypeKind = "items" | "classes" | "races" | "abilities" | "templates" | "tables" | "skills";
export const KIND_SEGMENT: Record<CodexKind, string> = {
  spells: "conjuros",
  feats: "dotes",
  rules: "reglas",
  items: "objetos",
  classes: "clases",
  races: "razas",
  abilities: "aptitudes",
  templates: "plantillas",
  tables: "tablas",
  skills: "habilidades",
};

/** Biblioteca de Pathfinder 1e (Codex, edición en la ruta). */
const PF = "/biblioteca/pf1";
const LIB = "/biblioteca";

/** Algunos DTOs traen el id opcional; el link se arma igual que antes (con el valor tal cual). */
type Id = number | string | undefined;

/** Herramientas que se pueden abrir en una ventana flotante o independiente. */
export type ToolId = "initiative" | "dice" | "crafting";

/** Segmento de cada herramienta en /herramientas/… y /ventana/…. */
const TOOL_SLUG: Record<ToolId, string> = { initiative: "iniciativa", dice: "tiradas", crafting: "fabricacion" };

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
    crafting: "/herramientas/fabricacion",
    /** Un cálculo de fabricación compartido: el pedido va en el fragmento (#d=…), no se guarda nada. */
    craftingShared: "/herramientas/fabricacion/compartido",
    /** La herramienta en la página, opcionalmente con el contexto de una campaña. */
    page: (tool: ToolId, campaignId?: number | null) => withCampaign(`/herramientas/${TOOL_SLUG[tool]}`, campaignId),
  },
  /** Ventanas independientes del navegador: la herramienta sola, sin barra ni pie. */
  window: (tool: ToolId, campaignId?: number | null) => withCampaign(`/ventana/${TOOL_SLUG[tool]}`, campaignId),
  library: {
    index: "/biblioteca",
    pathfinder: `${LIB}/pathfinder`,
    dnd: "/biblioteca/dnd",
    others: "/biblioteca/otros-sistemas",
    homebrew: "/biblioteca/contenido-casero",
    /** Ficha de un objeto casero (el Codex solo muestra contenido oficial). Pide sesión. */
    homebrewItem: (id: Id) => `/biblioteca/contenido-casero/objetos/${id}`,
    /** Contenido casero con el formulario de objeto abierto con una copia de este objeto. */
    duplicateItem: (id: Id) => `/biblioteca/contenido-casero?duplicarObjeto=${id}`,
  },
  /** Codex: listas y fichas de cualquier edición (`slug` de `lib/codex/editions.ts`). */
  codex: {
    list: (slug: string, kind: CodexKind) => `${LIB}/${slug}/${KIND_SEGMENT[kind]}`,
    item: (slug: string, kind: CodexKind, id: Id) => `${LIB}/${slug}/${KIND_SEGMENT[kind]}/${id}`,
  },
  /** Atajos de PF1, la edición con contenido oficial. */
  pf: {
    spells: `${PF}/conjuros`,
    spell: (id: Id) => `${PF}/conjuros/${id}`,
    /** Ruta vieja de una clase: redirige a la lista filtrada por esa clase. */
    spellClass: (id: Id) => `${PF}/conjuros/clase/${id}`,
    feats: `${PF}/dotes`,
    feat: (id: Id) => `${PF}/dotes/${id}`,
    /** Introducción del capítulo de dotes del libro básico, con la Tabla 5-1 enlazada a cada dote. */
    featsIntro: `${PF}/dotes/introduccion`,
    rules: `${PF}/reglas`,
    classes: `${PF}/clases`,
    rule: (id: Id) => `${PF}/reglas/${id}`,
    items: `${PF}/objetos`,
    item: (id: Id) => `${PF}/objetos/${id}`,
    /** Introducción del capítulo de equipo del libro básico, con las tablas 6-1 a 6-9 enlazadas a cada objeto. */
    itemsIntro: `${PF}/objetos/introduccion`,
    skills: `${PF}/habilidades`,
    /** Introducción del capítulo de habilidades del libro básico (cómo se adquieren, pruebas, tabla 4-3). */
    skillsIntro: `${PF}/habilidades/introduccion`,
  },
} as const;

/** Prefijos que exigen sesión (los usa el middleware). */
export const PRIVATE_PREFIXES = [ROUTES.campaigns, ROUTES.profile, ROUTES.library.homebrew, ROUTES.admin];

/**
 * Rutas viejas → nuevas (redirecciones permanentes en next.config.ts). Cada destino es final:
 * ninguna redirección apunta a otra fuente de esta lista.
 */
export const LEGACY_ROUTES: Array<[string, string]> = [
  // Codex (2026-12-13): la edición pasa a la ruta. La portada /biblioteca/pathfinder se queda.
  ["/biblioteca/pathfinder/:path+", `${PF}/:path+`],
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
