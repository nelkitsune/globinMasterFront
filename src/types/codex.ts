import type { Construction } from "@/types/craftingCampaign";
import type { AppLocale } from "@/i18n/config";
import type { EditionCode } from "@/types/content";

/** Tipos de `/api/codex/*` (ver `CodexDtos` en el backend). */

export interface CodexPage<T> {
  items: T[];
  /** Todos los que cumplen los filtros, no solo los de esta página. */
  total: number;
  page: number;
  size: number;
}

export interface NamedCode {
  code: string;
  name: string;
}

/** Fuente: código del libro, título (del registro, en inglés) y páginas tal como vinieron. */
export interface SourceRef {
  book: string;
  title: string;
  pages: string | null;
}

/** Nivel en una clase (`kind` = CLASS) o en una lista de acceso (DOMAIN, BLOODLINE…). */
export interface LevelRef {
  kind: string;
  code: string;
  name: string;
  level: number;
}

interface CodexBase {
  id: number;
  edition: EditionCode;
  official: boolean;
  name: string;
  alternateName: string | null;
  contentLocale: AppLocale;
  /** Idiomas en los que existe; el contenido sin traducción viene solo en inglés. */
  availableLocales: AppLocale[];
  sources: SourceRef[];
}

export interface CodexSpell extends CodexBase {
  school: NamedCode | null;
  subschool: NamedCode | null;
  levels: LevelRef[];
  descriptors: NamedCode[];
  components: {
    verbal: boolean | null;
    somatic: boolean | null;
    material: boolean | null;
    focus: boolean | null;
    divineFocus: boolean | null;
  };
  spellResistance: boolean | null;
  summary: string | null;
}

export interface CodexFeat extends CodexBase {
  tipos: string[];
  prerequisitesText: string | null;
}

export interface CodexRule extends CodexBase {
  category: NamedCode | null;
  parentCategory: NamedCode | null;
  abilityBonus: number | null;
  abilityPriceGp: number | null;
  casterLevel: number | null;
  /** La habilidad que reemplaza a esta página de reglas (V76): su ficha redirige ahí. */
  skillId?: number | null;
}

export interface CodexFeatDetail {
  item: CodexFeat;
  requiredBy: { id: number; name: string }[];
}

export interface FacetCount {
  code: string;
  name: string | null;
  count: number;
}

export interface CodexFacets {
  edition: EditionCode;
  type: "SPELL" | "FEAT" | "RULE" | "ITEM" | "CLASS" | "RACE" | "ABILITY" | "TEMPLATE" | "TABLE";
  total: number;
  withoutSource: number;
  books: { code: string; title: string; count: number }[];
  schools: (FacetCount & { subschools: FacetCount[] })[];
  classes: FacetCount[];
  lists: (FacetCount & { kind: string })[];
  descriptors: FacetCount[];
  tipos: FacetCount[];
  categories: (FacetCount & { parent: string | null })[];
  bonuses: FacetCount[];
  /** Tipos de PF1 completo: valores de cada parámetro de filtro (clave = parámetro de la API). */
  groups: Record<string, FacetCount[]>;
}

// =========================================================================== PF1 completo (V71)

/** Lo común de objetos, clases, razas, aptitudes, plantillas y tablas (`CodexTypeDtos.Head`). */
export interface TypeHead {
  id: number;
  edition: EditionCode;
  name: string;
  alternateName: string | null;
  contentLocale: AppLocale;
  availableLocales: AppLocale[];
  sources: SourceRef[];
}

export interface Link {
  id: number;
  name: string | null;
}

export interface LevelLink extends Link {
  level: number;
}

export interface CodexItem {
  head: TypeHead;
  category: string;
  subtype: NamedCode | null;
  /** En piezas de cobre. */
  priceCp: number | null;
  weight: number | null;
  handling: NamedCode | null;
  damageSmall: string | null;
  damageMedium: string | null;
  critRange: number | null;
  critMult: number | null;
  rangeFt: number | null;
  armorType: NamedCode | null;
  armorBonus: number | null;
  maxDex: number | null;
  armorCheckPenalty: number | null;
  spellFailure: number | null;
  slot: NamedCode | null;
  casterLevel: number | null;
  auraSchool: string | null;
  /** Cargas de una varita o un bastón (solo los caseros; V80). */
  charges?: number | null;
  damageTypes: NamedCode[];
  weaponGroups: NamedCode[];
  properties: NamedCode[];
}

export interface CodexClass {
  head: TypeHead;
  classType: string | null;
  hitDie: number | null;
  bab: string | null;
  fort: string | null;
  ref: string | null;
  will: string | null;
  skillRanks: number | null;
  castingType: string | null;
  castingProgression: string | null;
  castingAbility: string | null;
  spellTradition: string | null;
  wealth: string | null;
}

export interface CodexRace {
  head: TypeHead;
  group: string | null;
  size: NamedCode | null;
  creatureType: NamedCode | null;
  speeds: Record<string, number>;
  abilityMods: Record<string, number>;
}

export interface CodexAbility {
  head: TypeHead;
  kind: string;
  abilityType: string | null;
  tags: NamedCode[];
  classes: Link[];
}

export interface CodexTemplate {
  head: TypeHead;
  crOffset: number | null;
  simple: boolean | null;
  acquired: boolean | null;
  inherited: boolean | null;
  abilityCount: number;
}

/**
 * Habilidad (V76). `armorPenalty`/`trainedOnly` null = sin dato (las opcionales de Unchained); `optional`:
 * habilidad de trasfondo de Unchained, fuera del libro básico. `ability`: STR…CHA.
 */
export interface CodexSkill {
  head: TypeHead;
  code: string;
  ability: string;
  armorPenalty: boolean | null;
  trainedOnly: boolean | null;
  optional: boolean;
}

/**
 * Fila de la Tabla 5-1 (dotes del libro básico): la sangría del libro (0 = dote sin otra dote de la tabla como
 * prerrequisito; 1 a 3, las que salen de la de arriba) y la dote que nombra (`id` null si no está en la base).
 */
export interface BookRowFeat {
  level: number;
  externalId: string;
  id: number | null;
}

/**
 * Fila de las tablas 6-4, 6-6 y 6-9 (equipo del libro básico): la sangría del libro y los objetos que nombra
 * (`items`: los que están en la base, con id y nombre; puede haber varios, como las bardas, o ninguno, como
 * los servicios).
 */
export interface BookRowItems {
  level: number;
  externalIds: string[];
  items?: { id: number; name: string }[];
}

/** Fila de apartado de una tabla del libro ("Armas sencillas"), antes de la fila `row`; `level` 0 o 1. */
export interface BookRowGroup {
  row: number;
  level: number;
  text: string;
}

/** Encabezado que agrupa las columnas `from` a `to` (inclusive): "Velocidad base" en la tabla de bardas. */
export interface BookColumnGroup {
  title: string | null;
  from: number;
  to: number;
}

/** Tabla del libro: título, columnas, filas (la primera celda es el encabezado de la fila) y notas. */
export interface BookTable {
  title: string | null;
  columns: string[];
  rows: string[][];
  notes: string[];
  /** Encabezado que agrupa las columnas desde `from` hasta el final ("Número de seguidores/nivel"). */
  group?: { title: string; from: number } | null;
  /** Solo en la Tabla 5-1: una entrada por fila, con la dote que nombra. */
  rowFeats?: BookRowFeat[] | null;
  /** Encabezados que agrupan columnas, en cualquier posición (capítulo 6). */
  columnGroups?: BookColumnGroup[] | null;
  /** Filas de apartado, intercaladas antes de la fila que indican (tablas 6-4, 6-6 y 6-9). */
  rowGroups?: BookRowGroup[] | null;
  /** Tablas 6-4, 6-6 y 6-9: una entrada por fila, con los objetos que nombra. */
  rowItems?: BookRowItems[] | null;
}

/** Bloque del texto de un libro: párrafo, título, lista o tabla (los capítulos de habilidades y dotes, en español). */
export type BookBlock =
  /** `label`: el nombre en negrita con que el libro abre el párrafo ("Adamantita: …"). */
  | { type: "p"; text: string; label?: string | null }
  /** `level` 1: apartado principal del capítulo; 2 (o sin dato): un apartado dentro de él. */
  | { type: "h"; text: string; level?: number | null }
  | { type: "list"; items: string[] }
  | ({ type: "table" } & BookTable);

/** Campos de una dote que pueden llevar tablas del libro adentro. */
export type FeatTextField = "description" | "prerequisites" | "benefit" | "normal" | "special";

/** Tabla del libro dentro de un campo de una dote (V78): va después del párrafo `afterParagraph` (desde 0). */
export interface FeatBookTable extends BookTable {
  field: FeatTextField;
  afterParagraph: number;
}

/** Sección de libro que no es contenido (la introducción de un capítulo). */
export interface BookSection {
  code: string;
  edition: EditionCode;
  title: string;
  contentLocale: AppLocale;
  availableLocales: AppLocale[];
  blocks: BookBlock[];
  sourceText: string | null;
}

export interface CodexTable {
  head: TypeHead;
  group: string;
  formula: string;
  resultCount: number;
}

export interface ClassExtra {
  skills: NamedCode[];
  /** Habilidades de trasfondo (regla opcional de Pathfinder Unchained). */
  backgroundSkills: NamedCode[];
  armorProficiencies: NamedCode[];
  weaponProficiencies: NamedCode[];
  features: LevelLink[];
  /** ANY, NON_LAWFUL, ANY_NEUTRAL, ANY_LAWFUL, LG o DEITY (solo las clases del libro básico). */
  alignment: string | null;
  bonusLanguages: NamedCode[];
  /** Primer nivel de conjuro de cada tabla (0 si se preparan trucos, 1 si son a voluntad). */
  spellsPerDayFrom: number | null;
  spellsKnownFrom: number | null;
  /** DOMAIN: el libro suma "+1" por nivel de conjuro (clérigo). */
  bonusSlot: string | null;
  levels: ClassLevelRow[];
  /** Rasgos con su texto, en el orden del libro (las demás clases, en el de Foundry). */
  traits: ClassTrait[];
  /** Opciones agrupadas: familias (escuelas, dominios, linajes…), etiquetas y el resto. */
  options: OptionGroup[];
  /** Código de la clase en el filtro de conjuros (WIZARD), o null si no tiene lista. */
  spellClass: string | null;
  /** Tablas del libro básico (familiares del mago, secretos del maestro del saber); solo en español. */
  bookTables: Partial<
    Record<"FAMILIARS" | "FAMILIARS_NOTE" | "FAMILIAR_ABILITIES" | "LOREMASTER_SECRETS" | "LOREMASTER_SECRETS_NOTE", string[][]>
  >;
  /** Requisitos de una clase de prestigio (texto del libro, solo en español). */
  requirements: string | null;
  /** Código de habilidad de clase -> id de su habilidad en el Codex (una especialidad remite a su habilidad). */
  skillIds?: Record<string, number>;
  /** Cuántas habilidades cualesquiera elige la clase como habilidades de clase (el experto, 10); null = lista fija. */
  skillChoice?: number | null;
}

export interface ClassTrait {
  id: number;
  name: string;
  /** Primer nivel en que se gana. */
  level: number;
  /** EX, SU o SP. */
  abilityType: string | null;
  description: string | null;
  contentLocale: AppLocale;
}

export interface OptionGroup {
  /** SCHOOL, DOMAIN, SUBDOMAIN, BLOODLINE, MYSTERY (familias), TAG u OTHER. */
  section: string;
  code: string | null;
  name: string | null;
  header: { id: number; name: string } | null;
  items: { id: number; name: string }[];
}

/**
 * Fila de la tabla por nivel; `special` es la columna del libro básico, solo en español. `spellsNote`: la columna
 * "Conjuros por día" de una clase de prestigio ("+1 nivel de clase existente").
 */
export interface ClassLevelRow {
  level: number;
  spellsPerDay: number[];
  spellsKnown: number[];
  special: string | null;
  monk: { flurry: string; unarmedDamage: string; acBonus: number; fastMovementFt: number } | null;
  spellsNote: string | null;
}

export interface RaceExtra {
  languages: NamedCode[];
  subtypes: NamedCode[];
}

export interface AbilityExtra {
  gainedBy: LevelLink[];
  templates: Link[];
}

/**
 * Ficha de una habilidad: `blocks` si el texto mostrado los tiene (el español del libro básico); si no, vale
 * la descripción. `classes`: las clases que la tienen como habilidad de clase; `specialties`: las de Saber.
 */
export interface SkillExtra {
  blocks: BookBlock[] | null;
  classes: Link[];
  specialties: NamedCode[];
}

export interface TemplateExtra {
  abilities: Link[];
}

export interface TableExtra {
  results: { min: number; max: number; text: string; table: Link | null; item: Link | null }[];
  usedBy: Link[];
}

/** Tabla del libro dentro de la descripción de un objeto (V79): va después del párrafo `afterParagraph`. */
export interface ItemBookTable extends BookTable {
  afterParagraph: number;
}

export interface ItemExtra {
  tables: Link[];
  /** Tablas del libro en la descripción mostrada (solo el español del libro básico; si no, null). */
  bookTables?: ItemBookTable[] | null;
  /** Objeto maldito (V82). */
  cursed?: boolean;
  /** Veneno de la Tabla 16-2; los textos solo en español (null en inglés). */
  poison?: ItemPoison | null;
  /** De un objeto maldito: los objetos cuya creación podría darlo (línea «CREACIÓN» del libro). */
  cursedOrigins?: CursedOrigin[];
  /** De un objeto mágico: los objetos malditos que su creación podría dar. */
  cursedVariants?: Link[];
  /** Bloque «CONSTRUCCIÓN» del libro básico (V83, solo en español). */
  construction?: Construction | null;
}

export type PoisonDelivery = "CONTACT" | "INGESTED" | "INHALED" | "INJURY" | "SPELL";

export interface ItemPoison {
  delivery: PoisonDelivery;
  /** Null: el libro no da una CD fija (veneno prismático verde). */
  fortDc: number | null;
  onset: string | null;
  frequency: string | null;
  effect: string | null;
  initialEffect: string | null;
  secondaryEffect: string | null;
  cure: string | null;
}

export interface CursedOrigin {
  /** Texto del libro (solo en español). */
  label: string | null;
  item: Link | null;
  enhancement: number | null;
  magicType: string | null;
}

/** Tarjeta y datos de la ficha de cada tipo. */
export interface CodexTypeMap {
  items: { card: CodexItem; extra: ItemExtra };
  classes: { card: CodexClass; extra: ClassExtra };
  races: { card: CodexRace; extra: RaceExtra };
  abilities: { card: CodexAbility; extra: AbilityExtra };
  templates: { card: CodexTemplate; extra: TemplateExtra };
  tables: { card: CodexTable; extra: TableExtra };
  skills: { card: CodexSkill; extra: SkillExtra };
}

export interface CodexTypeDetail<K extends keyof CodexTypeMap> {
  item: CodexTypeMap[K]["card"];
  description: string | null;
  sourceText: string | null;
  extra: CodexTypeMap[K]["extra"];
}
