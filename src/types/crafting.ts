import type { EditionCode } from "@/types/content";
import type { CodexItem } from "@/types/codex";

/** Número exacto (num/den) con su texto ya formateado por el servidor. */
export interface CraftNum {
  num: number;
  den: number;
  text: string;
}

/** Monto en piezas de cobre (num/den) con su texto en po. */
export type CraftMoney = CraftNum;

export type CraftPeriod = "WEEK" | "DAY";
export type CraftTools = "NORMAL" | "IMPROVISED" | "MASTERWORK";
export type CraftMasterwork = "NONE" | "WEAPON" | "DOUBLE_WEAPON" | "AMMO" | "ARMOR" | "SHIELD" | "TOOL";
export type CraftOutcome = "SUCCESS" | "NO_PROGRESS" | "RUIN" | "UNKNOWN";

/** Pedido de cálculo de Artesanía (`CraftingDtos.MundaneRequest`). */
export interface MundaneCraftRequest {
  edition?: EditionCode;
  itemId?: number;
  dcRow?: string;
  unitPriceCp?: number;
  quantity?: number;
  armorBonus?: number;
  /** Arco compuesto, para el precio por Fuerza (a mano; con un objeto lo deduce el servidor). */
  bow?: "COMPOSITE_SHORT" | "COMPOSITE_LONG";
  strength?: number;
  masterwork?: CraftMasterwork;
  size?: string;
  humanoid?: boolean;
  /** Multiplicador elegido por el usuario para un arma de un tamaño que el libro no da ("4", "1/2", "1,5"). */
  sizeMultiplier?: string;
  repair?: boolean;
  skillBonus?: number;
  tools?: CraftTools;
  alchemyLab?: boolean;
  raiseDc?: boolean;
  period?: CraftPeriod;
  /** Tirada supuesta; sin valor, elige 10. */
  d20?: number;
  /** Veneno (R-VEN-04): el fabricante tiene el rasgo de clase «uso de venenos». */
  poisonUse?: boolean;
  /** Material especial (R-MAT, Etapa 5): el objeto se fabrica entero de ese material (D-08). */
  material?: MaterialRequest;
  /**
   * Progreso en po (dote de alquimia de un libro que todavía no está cargado). Solo cuenta en Artesanía
   * (alquimia); sin la regla cargada, el resultado deja de ser oficial.
   */
  progressInGold?: boolean;
  /** A mano, con `masterwork: "TOOL"`: cuánto cuesta de más la versión de gran calidad (R-MUN-34), en pc. */
  masterworkPriceCp?: number;
}

// ------------------------------------------------------------------ materiales especiales (Etapa 5)

export type MaterialCode = "ADAMANTINE" | "COLD_IRON" | "DARKWOOD" | "MITHRAL" | "DRAGONHIDE" | "ALCHEMICAL_SILVER";
export type MaterialKind = "WEAPON" | "DOUBLE_WEAPON" | "AMMO" | "ARMOR" | "SHIELD" | "OTHER";
export type MaterialHandling = "LIGHT" | "ONE_HANDED" | "TWO_HANDED";
export type MaterialArmorCategory = "LIGHT" | "MEDIUM" | "HEAVY";
export type MaterialRequires = "METAL_PARTS" | "MOSTLY_METAL" | "MOSTLY_WOOD" | "ARMOR_OR_SHIELD";

/**
 * Material del pedido (`CraftingDtos.MaterialRequest`). Con un objeto de la biblioteca, el servidor deduce tipo,
 * manejo, categoría y peso; a mano los da el usuario. `composition`: el usuario confirma que el objeto cumple el
 * requisito del material (metal o madera).
 */
export interface MaterialRequest {
  code: string;
  heads?: "ONE" | "BOTH";
  composition?: boolean;
  kind?: MaterialKind;
  handling?: MaterialHandling;
  armorCategory?: MaterialArmorCategory;
  /**
   * Peso en libras ("4", "2,5"). Con un objeto de la biblioteca, cuánto pesa la parte hecha de ese material (no más
   * que el objeto); sin valor, el objeto entero.
   */
  weightLb?: string;
}

/** Material del resultado: cómo cambia los datos del objeto. */
export interface MaterialInfo {
  code: string;
  name: string;
  rule: string;
  masterworkIncluded: boolean;
  effects: CraftLine[];
}

export interface MaterialOption {
  code: MaterialCode;
  name: string;
  rule: string;
  requires: MaterialRequires;
  requiresText: string;
  masterworkIncluded: boolean;
  /** Tipos de objeto a los que el libro les da precio. */
  targets: string[];
  /** El primer bonificador de mejora cuesta más (hierro frío). */
  firstEnhancement: boolean;
  /** Tipos de objeto a los que se les cobra por libra (mithril y madera oscura en «cualquier objeto»). */
  perPoundTargets: string[];
}

/** Fabricar un veneno (R-VEN): lo devuelve el cálculo mundano cuando el objeto es un veneno. */
export interface CraftPoisonInfo {
  fortDc: number;
  delivery: string;
  deliveryName: string;
  /** Caras del d20 (de 20) que exponen al fabricante en cada prueba (0 con «uso de venenos»). */
  exposureFaces: number;
  poisonUse: boolean;
}

export interface CraftRowInfo {
  key: string;
  name: string;
  skill: string;
  skillName: string;
  dc: number | null;
  /** Fila que se elige a mano (objetos comunes por complejidad). */
  manual: boolean;
  /** Tipos de gran calidad que admite la fila (R-MUN-18): ninguno en alquimia ni trampas. */
  masterwork: CraftMasterwork[];
  /** Lo que se fabrica con ella se puede reparar (no la alquimia, que se gasta al usarse). */
  repairable: boolean;
}

/** Herramienta con versión de gran calidad en la biblioteca (R-MUN-34): el componente cuesta la diferencia. */
export interface CraftMasterworkTool {
  itemId: number;
  name: string;
  price: CraftMoney;
  component: CraftMoney;
}

export interface CraftEstimate {
  takeTen: boolean;
  d20: number;
  total: number;
  outcome: CraftOutcome;
  outcomeLabel: string;
  margin: number;
  progressPerCheck: CraftMoney | null;
  /** Pruebas exitosas necesarias; null si con esa tirada no avanza. */
  checks: number | null;
  /** Semanas o días hasta terminar. */
  periods: CraftNum | null;
  /** Caras del d20 (de 20) que dan cada resultado. */
  odds: { success: number; noProgress: number; ruin: number };
}

export interface CraftComponent {
  key: "STANDARD" | "MASTERWORK" | "REPAIR";
  label: string;
  price: CraftMoney;
  dc: number;
  rawMaterials: CraftMoney | null;
  ruinCost: CraftMoney | null;
  estimate: CraftEstimate | null;
}

/** Línea de la explicación, con la regla de la que sale. */
export interface CraftLine {
  key: string;
  text: string;
  rule: string | null;
}

export interface CraftUsedRule {
  code: string;
  version: number;
  status: string;
  origin: "OFFICIAL" | "HOMEBREW";
  name: string | null;
}

export interface MundaneCraftResult {
  edition: EditionCode;
  item: { id: number; name: string; category: string; subtype: string | null; official: boolean } | null;
  row: CraftRowInfo | null;
  period: CraftPeriod;
  marketPrice: CraftMoney;
  rawMaterials: CraftMoney | null;
  /** Lo que se cobra: la materia prima redondeada hacia arriba a la pieza de cobre. */
  rawMaterialsCharge: CraftMoney;
  totalDays: CraftNum | null;
  checkBonus: number;
  modifiers: Array<{ key: string; label: string; value: number; rule: string }>;
  components: CraftComponent[];
  /** Todas las reglas usadas son oficiales y verificadas. */
  official: boolean;
  /** No quedó nada sin calcular. */
  complete: boolean;
  steps: CraftLine[];
  notes: CraftLine[];
  unsupported: CraftLine[];
  rules: CraftUsedRule[];
  /** Solo si el objeto es un veneno. */
  poison: CraftPoisonInfo | null;
  /** Solo con un material especial. */
  material: MaterialInfo | null;
  /**
   * Con cantidad mayor que 1: cuántas unidades se terminan por período y el progreso que sobra para el
   * siguiente. Es la lectura de la herramienta (el libro no trata los lotes) y lo dice una nota.
   */
  batch: CraftBatch | null;
  /** Solo con una herramienta que tiene versión de gran calidad en la biblioteca. */
  masterworkTool: CraftMasterworkTool | null;
}

export interface CraftBatch {
  quantity: number;
  unitPrice: CraftMoney;
  unitsPerPeriod: number;
  carry: CraftMoney;
}

export interface CraftOption {
  key: string;
  label: string;
}

/** Grupos de la lista de objetos mundanos para explorar (GET /api/crafting/mundane/items). */
export type CatalogGroupCode = "WEAPONS" | "AMMO" | "ARMOR" | "ALCHEMY" | "POISON" | "TOOLS" | "OTHER";

export interface CatalogSub {
  code: string;
  name: string;
  count: number;
}

export interface CatalogGroup {
  code: CatalogGroupCode;
  name: string;
  count: number;
  subs: CatalogSub[];
}

/** Una página de la lista: `total` con el grupo pedido, `all` sin grupo; los conteos, con la búsqueda. */
export interface MundaneCatalog {
  items: CodexItem[];
  total: number;
  page: number;
  size: number;
  all: number;
  groups: CatalogGroup[];
}

export interface MundaneCraftOptions {
  edition: EditionCode;
  rows: CraftRowInfo[];
  sizes: CraftOption[];
  masterwork: CraftOption[];
  tools: CraftOption[];
  takeTen: boolean;
  takeTwenty: boolean;
  dcRaise: number;
  maxStrength: number;
  conflicts: string[];
  /** Filas de la Tabla 4-4 que son armas (R-MUN-33). */
  weaponSizeRows: string[];
  weaponSizes: CraftWeaponSize[];
  materials: MaterialOption[];
}

/** Tamaño de arma: `book` es el multiplicador del libro; si es null lo elige el usuario y `suggested` es la sugerencia. */
export interface CraftWeaponSize {
  key: string;
  label: string;
  book: CraftNum | null;
  suggested: CraftNum | null;
}

export type CraftRuleStatus = "PENDING_RESEARCH" | "IN_REVIEW" | "VERIFIED" | "PUBLISHED" | "OBSOLETE";

export interface CraftRule {
  code: string;
  kind: string;
  category: string;
  appliesTo: string | null;
  status: CraftRuleStatus;
  version: number;
  introducedAt: string;
  decision: string | null;
  /** Se usa en los cálculos (verificada o publicada). */
  usable: boolean;
  name: string;
  summary: string;
  explanation: string | null;
  textLocale: string;
  sources: Array<{ bookCode: string; bookTitle: string; pages: string | null }>;
  params: unknown;
}

// ------------------------------------------------------------------ objetos mágicos (Etapa 3)

export type MagicItemType = "ARMOR" | "SHIELD" | "WEAPON" | "RING" | "STAFF" | "ROD" | "WONDROUS" | "SCROLL" | "POTION" | "WAND";
/** Cómo se calcula el precio: fórmula de conjuro, bastón, bonificador efectivo o efectos de la Tabla 15-29. */
export type MagicForm = "SPELL" | "STAFF" | "ENHANCEMENT" | "EFFECTS";
export type MagicPricing = "OFFICIAL" | "APPROXIMATE" | "ESTIMATE" | "PUBLISHED";

export interface MagicStaffSpellRequest {
  spellId?: number;
  name?: string;
  level?: number;
  chargesPerUse?: number;
  componentGp?: string;
  /** Con un conjuro de la biblioteca: la clase de la que se toma el nivel (sin valor, la de menor NL). */
  spellClass?: string;
}

export interface MagicEffectRequest {
  row: string;
  /** Sin valor solo con {@link spellId}: el nivel sale del conjuro. */
  value?: number;
  /** Efecto de conjuro: el conjuro de la biblioteca (el nivel sale de la clase elegida o de la de menor NL). */
  spellId?: number;
  spellClass?: string;
  /** Efecto de conjuro a mano: el nombre, para la explicación. */
  spellName?: string;
  casterLevel?: number;
  chargesPerDay?: number;
  duration?: string;
  componentGp?: string;
  /** Multiplicador propio para lo que el libro no cubre (D-21): el resultado deja de ser oficial. */
  customFactor?: string;
}

export interface MagicCrafterRequest {
  casterLevel: number;
  hasFeat: boolean;
  hasSpell: boolean;
  missingPrereqs: number;
  skillBonus: number;
  /** Sin valor, elige 10. */
  d20?: number;
  /** Tiene las dotes metamágicas elegidas (D-12); sin valor, se dan por cumplidas. */
  hasMetamagic?: boolean;
  /** Claves de los requisitos del libro (`MagicPrerequisite.key`) que no cumple; cada uno suma +5 a la CD. */
  missingRequirements?: string[];
}

/** Pedido de cálculo de un objeto mágico (`CraftingDtos.MagicRequest`). */
export interface MagicCraftRequest {
  edition?: EditionCode;
  type: MagicItemType;
  casterLevel?: number;
  spellId?: number;
  spellLevel?: number;
  spellClass?: string;
  personalRange?: boolean;
  componentGp?: string;
  staffSpells?: MagicStaffSpellRequest[];
  baseItemId?: number;
  /** Solo con un arma escrita a mano: cuerpo a cuerpo o a distancia. */
  weaponUse?: WeaponUse;
  baseItemCp?: number;
  enhancement?: number;
  abilityIds?: number[];
  itemId?: number;
  publishedPriceCp?: number;
  effects?: MagicEffectRequest[];
  slotted?: boolean;
  similar?: boolean;
  restriction?: string;
  upgradeFromCp?: number;
  crafter?: MagicCrafterRequest;
  rush?: boolean;
  adventuring?: boolean;
  distracted?: boolean;
  /** Dotes metamágicas (códigos de `MagicCraftOptions.metamagic`) y nivel con Intensificar conjuro (D-12). */
  metamagic?: string[];
  heightenTo?: number;
  /** Munición en lote (D-29); con `baseItemId` lo deduce el servidor. */
  ammunition?: boolean;
  /** Arma doble: el segundo extremo lleva su propia mejora y aptitudes (D-29). */
  doubleWeapon?: boolean;
  secondEnhancement?: number;
  secondAbilityIds?: number[];
  /** Reparar en vez de crear (D-30). */
  repair?: boolean;
  /** Material especial del arma, la armadura o el escudo base (R-MAT). */
  material?: MaterialRequest;
}

/** Dote metamágica: niveles que sube el espacio (null en Intensificar conjuro, que fija el nivel). */
export interface MagicMetamagic {
  key: string;
  label: string;
  adjust: number | null;
}

/** Reparar el objeto (R-MAG-47). */
export interface MagicRepair {
  cost: CraftMoney;
  costCharge: CraftMoney;
  hours: CraftNum | null;
  days: CraftNum | null;
}

/** Cuerpo a cuerpo o a distancia (tablas 15-9 y 15-10, R-MAG-39). */
export type WeaponUse = "MELEE" | "RANGED";

export interface MagicAbility {
  id: number;
  name: string;
  bonus: number | null;
  price: CraftMoney | null;
  casterLevel: number | null;
  /** Para qué armas sirve; sin valor, no hay dato y no se filtra. */
  uses?: WeaponUse[] | null;
}

export interface MagicTypeInfo {
  key: MagicItemType;
  label: string;
  feat: string;
  featLabel: string;
  featCl: number;
  skills: CraftOption[];
  pricing: MagicPricing;
  pricingLabel: string;
  form: MagicForm;
  /** null: lo elige el diseño (objeto maravilloso). */
  slotted: boolean | null;
  maxSpellLevel: number | null;
  charges: number | null;
  minCasterLevel: number | null;
  notPersonal: boolean;
}

export interface MagicEffectRow {
  key: string;
  label: string;
  /** SQUARE, SPELL_LEVEL_SQUARE, SPELL_RESISTANCE o SPELL. */
  mode: string;
  min: number | null;
}

export interface MagicCraftOptions {
  edition: EditionCode;
  types: MagicTypeInfo[];
  spellClasses: CraftOption[];
  effectRows: MagicEffectRow[];
  durations: CraftOption[];
  restrictions: CraftOption[];
  maxEnhancement: number;
  maxEffective: number;
  minEnhancementWithAbility: number;
  abilities: Partial<Record<"WEAPON" | "ARMOR" | "SHIELD", MagicAbility[]>>;
  takeTen: boolean;
  maxEffects: number;
  conflicts: string[];
  metamagic: MagicMetamagic[];
  maxMetamagicLevel: number | null;
  /** Proyectiles por lote de munición mágica; null sin la regla. */
  ammunitionBatch: number | null;
  doubleWeapon: boolean;
  repair: boolean;
  materials: MaterialOption[];
}

export interface MagicSpellInfo {
  id: number;
  name: string;
  spellClass: string;
  spellClassLabel: string;
  level: number;
  personal: boolean;
  classes: { spellClass: string; label: string; level: number; minCasterLevel: number | null }[];
}

export interface MagicRequirement {
  key: string;
  text: string;
  /** MET, BLOCKING (no se puede crear), DC_PLUS (suma a la CD) o UNKNOWN (sin datos del fabricante). */
  status: "MET" | "BLOCKING" | "DC_PLUS" | "UNKNOWN";
  dcPlus: number;
  rule: string | null;
}

export interface MagicCheck {
  bonus: number;
  takeTen: boolean;
  d20: number;
  total: number;
  outcome: "SUCCESS" | "FAIL" | "CURSED";
  outcomeLabel: string;
  successFaces: number;
  failFaces: number;
  curseFaces: number;
}

export interface MagicItemRef {
  id: number;
  name: string;
  category: string;
  subtype: string | null;
  official: boolean;
}

export interface MagicCraftResult {
  edition: EditionCode;
  type: MagicItemType;
  typeLabel: string;
  pricing: MagicPricing;
  pricingLabel: string;
  item: MagicItemRef | null;
  baseItem: MagicItemRef | null;
  spell: MagicSpellInfo | null;
  abilities: MagicAbility[];
  marketPrice: CraftMoney;
  basePrice: CraftMoney;
  creationCost: CraftMoney;
  creationCostCharge: CraftMoney;
  suppliedItem: CraftMoney | null;
  itemCasterLevel: number;
  minCasterLevel: number | null;
  feat: string;
  featLabel: string;
  skills: CraftOption[];
  dc: number;
  check: MagicCheck | null;
  requirements: MagicRequirement[];
  ready: boolean;
  hours: CraftNum | null;
  days: CraftNum | null;
  charges: number | null;
  official: boolean;
  complete: boolean;
  steps: CraftLine[];
  notes: CraftLine[];
  unsupported: CraftLine[];
  rules: CraftUsedRule[];
  /** Nivel del espacio con dotes metamágicas (null sin ellas). */
  effectiveSpellLevel: number | null;
  /** Proyectiles del lote (null si no es munición). */
  batch: number | null;
  repair: MagicRepair | null;
  /** Objetos malditos específicos que podría dar fallar la creación por 5 o más (R-MAL-06). */
  cursedVariants: CursedVariant[];
  /** Solo con un material especial. */
  material: MaterialInfo | null;
  /** Requisitos del bloque «CONSTRUCCIÓN» del objeto, para marcarlos con casillas (vacío sin objeto del libro). */
  prerequisites: MagicPrerequisite[];
}

/** Un requisito del libro (`CraftingDtos.Prerequisite`): una casilla; las alternativas («A o B») van juntas. */
export interface MagicPrerequisite {
  key: string;
  kind: string;
  text: string;
  status: "MET" | "MISSING" | "UNKNOWN";
}

// ------------------------------------------------------------------------------------ objetos malditos

export type CurseCode = "DELUSION" | "OPPOSITE" | "INTERMITTENT" | "REQUIREMENT" | "DRAWBACK" | "DIFFERENT" | "SPECIFIC";
export type CurseIntermittent = "UNRELIABLE" | "DEPENDENT" | "UNCONTROLLED";

export interface CursedVariant {
  id: number;
  name: string;
  /** Texto de la línea «CREACIÓN» del libro que lo une a este objeto. */
  origin: string | null;
}

export interface CurseRequest {
  edition?: EditionCode;
  /** Tiradas de d% ya hechas (las que falten las tira el servidor). */
  rolls?: number[];
  intermittent?: CurseIntermittent;
  casterLevel?: number;
  itemId?: number;
  baseItemId?: number;
  enhancement?: number;
  type?: MagicItemType;
}

export interface CurseRollInfo {
  /** Id de la tabla en la biblioteca. */
  tableId: number;
  tableName: string;
  die: number;
  min: number;
  max: number;
  text: string;
  /** Objeto maldito de la Tabla 15-28. */
  item: { id: number; name: string } | null;
  rule: string;
}

export interface CurseResult {
  edition: EditionCode;
  code: CurseCode;
  codeName: string;
  rolls: CurseRollInfo[];
  /** Todas las tiradas, para repetir el pedido después de elegir. */
  dice: number[];
  needsChoice: boolean;
  intermittent: CurseIntermittent | null;
  intermittentOptions: CraftOption[];
  unreliablePercent: number | null;
  uncontrolledPercent: number | null;
  saveDc: number | null;
  removeDc: number | null;
  identifyMargin: number | null;
  /** Requisitos del libro (el director elige; no se sortean). */
  requirements: string[];
  variants: CursedVariant[];
  official: boolean;
  unsupported: CraftLine[];
  rules: CraftUsedRule[];
}
