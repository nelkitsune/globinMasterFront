import { describe, expect, it } from "vitest";
import type { CodexItem, CodexSpell } from "@/types/codex";
import type { MagicTypeInfo } from "@/types/crafting";
import {
  EMPTY_EFFECT,
  EMPTY_MAGIC_FORM,
  abilityAllowed,
  buildMagicRequest,
  isCustomFactor,
  legacyOtherPrereqs,
  validateMagicStep,
  weaponUseOf,
  type MagicCraftForm,
} from "./magicForm";

/** MV-01..06, MV-11, MV-14..15, MV-17 y MV-19: formulario de objetos mágicos (validación por paso y pedido al servidor). */

const type = (key: MagicTypeInfo["key"], form: MagicTypeInfo["form"], slotted: boolean | null = null): MagicTypeInfo => ({
  key, label: key, feat: "F", featLabel: "Dote", featCl: 1, skills: [], pricing: "OFFICIAL", pricingLabel: "Oficial",
  form, slotted, maxSpellLevel: null, charges: null, minCasterLevel: null, notPersonal: false,
});
const WAND = type("WAND", "SPELL");
const WEAPON = type("WEAPON", "ENHANCEMENT");
const WONDROUS = type("WONDROUS", "EFFECTS");
const RING = type("RING", "EFFECTS", true);
const STAFF = type("STAFF", "STAFF");

const form = (patch: Partial<MagicCraftForm>): MagicCraftForm => ({ ...EMPTY_MAGIC_FORM, ...patch });
const spell = { id: 829, name: "Bola de fuego", levels: [] } as unknown as CodexSpell;
const sword = { head: { id: 1421, name: "Espada larga" } } as unknown as CodexItem;

describe("magicForm", () => {
  it("MV-01: sin tipo no avanza; con un conjuro de la biblioteca el pedido lleva solo su id", () => {
    expect(validateMagicStep("item", form({}), undefined)).toEqual({ type: "typeRequired" });
    expect(validateMagicStep("item", form({ type: "WAND" }), WAND).spell).toBe("spellRequired");
    expect(buildMagicRequest(form({ type: "WAND", spell }), WAND)).toEqual({
      edition: "PF1E", type: "WAND", casterLevel: undefined, spellId: 829, componentGp: undefined,
      rush: false, adventuring: false, distracted: false,
    });
  });

  it("MV-02: a mano pide nivel de conjuro y clase o nivel de lanzador", () => {
    const f = form({ type: "WAND", spellSource: "manual", spellLevel: "3" });
    expect(validateMagicStep("item", f, WAND).casterLevel).toBe("casterLevelOrClass");
    expect(validateMagicStep("item", { ...f, spellClass: "WIZARD" }, WAND)).toEqual({});
    expect(validateMagicStep("item", { ...f, spellLevel: "10", casterLevel: "21" }, WAND)).toMatchObject({
      spellLevel: "spellLevel", casterLevel: "casterLevel",
    });
    expect(buildMagicRequest({ ...f, spellClass: "WIZARD", componentGp: "25,5" }, WAND)).toMatchObject({
      spellLevel: 3, spellClass: "WIZARD", personalRange: false, componentGp: "25,5",
    });
  });

  it("MV-03: armas y armaduras piden objeto base y al menos +1, también con aptitudes", () => {
    expect(validateMagicStep("item", form({ type: "WEAPON" }), WEAPON).baseItem).toBe("baseItemRequired");
    expect(validateMagicStep("item", form({ type: "WEAPON", baseItem: sword, enhancement: "0" }), WEAPON).enhancement).toBe("enhancementOrAbility");
    expect(validateMagicStep("item", form({ type: "WEAPON", baseItem: sword, enhancement: "0", abilityIds: [105] }), WEAPON).enhancement)
      .toBe("abilityNeedsEnhancement");
    expect(buildMagicRequest(form({ type: "WEAPON", baseItem: sword, abilityIds: [105] }), WEAPON)).toMatchObject({
      baseItemId: 1421, enhancement: 1, abilityIds: [105],
    });
    expect(buildMagicRequest(form({ type: "WEAPON", baseSource: "manual", baseItemGp: "15", enhancement: "2" }), WEAPON)).toMatchObject({
      baseItemCp: 1500, enhancement: 2,
    });
  });

  it("MV-04: el diseñador valida cada efecto y el espacio solo en los maravillosos", () => {
    const bad = form({ type: "WONDROUS", casterLevel: "5", effects: [{ ...EMPTY_EFFECT, value: "x", chargesPerDay: "11", customFactor: "0" }] });
    expect(validateMagicStep("item", bad, WONDROUS)).toMatchObject({
      slotted: "slotRequired",
      "effects.0.row": "effectRow",
      "effects.0.value": "effectValue",
      "effects.0.chargesPerDay": "chargesPerDay",
      "effects.0.customFactor": "customFactor",
    });
    const ok = form({
      type: "WONDROUS", casterLevel: "5", slotted: "no", similar: true,
      effects: [{ ...EMPTY_EFFECT, row: "resistance", value: "2" }, { ...EMPTY_EFFECT, row: "commandWord", value: "3", chargesPerDay: "2", customFactor: "1,5" }],
    });
    expect(buildMagicRequest(ok, WONDROUS)).toMatchObject({
      casterLevel: 5, slotted: false, similar: true, restriction: "NONE",
      effects: [
        { row: "resistance", value: 2, casterLevel: undefined, chargesPerDay: undefined },
        { row: "commandWord", value: 3, chargesPerDay: 2, customFactor: "1,5" },
      ],
    });
    // El anillo siempre ocupa espacio: no se pregunta ni viaja.
    const ring = buildMagicRequest(form({ type: "RING", casterLevel: "5", effects: [{ ...EMPTY_EFFECT, row: "deflection", value: "1" }] }), RING);
    expect(ring).not.toBeNull();
    expect(ring).not.toHaveProperty("slotted");
  });

  it("MV-05: un objeto publicado de la biblioteca no pide nivel de lanzador; a mano, sí", () => {
    const cloak = { head: { id: 801, name: "Capa de resistencia +1" } } as unknown as CodexItem;
    expect(validateMagicStep("item", form({ type: "WONDROUS", effectsMode: "published", publishedItem: cloak }), WONDROUS)).toEqual({});
    const manual = form({ type: "WONDROUS", effectsMode: "published", publishedSource: "manual", publishedGp: "1000" });
    expect(validateMagicStep("item", manual, WONDROUS).casterLevel).toBe("casterLevelRequired");
    expect(buildMagicRequest({ ...manual, casterLevel: "5" }, WONDROUS)).toMatchObject({ publishedPriceCp: 100000, casterLevel: 5 });
  });

  it("MV-19: el conjuro de un efecto de conjuro viaja por id (sin nivel); a mano, con nivel y nombre; un diseño viejo abre a mano", () => {
    const seeInvisible = { id: 2001, name: "Ver lo invisible", levels: [] } as unknown as CodexSpell;
    const rows = ["continuous", "commandWord"];
    const lib = form({ type: "WONDROUS", casterLevel: "3", slotted: "no", effects: [{ ...EMPTY_EFFECT, row: "continuous", duration: "DAY_OR_MORE" }] });
    expect(validateMagicStep("item", lib, WONDROUS, [], rows)).toEqual({ "effects.0.spell": "spellRequired" });
    const picked = { ...lib, effects: [{ ...lib.effects[0], spell: seeInvisible, spellClass: "WIZARD" }] };
    expect(validateMagicStep("item", picked, WONDROUS, [], rows)).toEqual({});
    expect(buildMagicRequest(picked, WONDROUS, { spellRows: rows })?.effects).toEqual([
      expect.objectContaining({ row: "continuous", value: undefined, spellId: 2001, spellClass: "WIZARD" }),
    ]);
    const manual = { ...lib, effects: [{ ...lib.effects[0], source: "manual" as const, value: "2", spellName: " Propio " }] };
    const sent = buildMagicRequest(manual, WONDROUS, { spellRows: rows })?.effects?.[0];
    expect(sent).toMatchObject({ value: 2, spellName: "Propio" });
    expect(sent?.spellId).toBeUndefined();
    // Un efecto guardado antes de esto no tiene source: se abre a mano y valida el nivel.
    const old = { row: "continuous", value: "", casterLevel: "", chargesPerDay: "", duration: "DAY_OR_MORE", componentGp: "", customFactor: "" };
    expect(validateMagicStep("item", form({ type: "WONDROUS", casterLevel: "3", slotted: "no", effects: [old] }), WONDROUS, [], rows))
      .toEqual({ "effects.0.value": "effectValue" });
    // Una fila que no es de conjuro ignora la biblioteca y no manda el nombre.
    const square = buildMagicRequest(form({ type: "WONDROUS", casterLevel: "3", slotted: "no", effects: [{ ...EMPTY_EFFECT, row: "resistance", value: "2", spellName: "x" }] }), WONDROUS, { spellRows: rows });
    expect(square?.effects?.[0]).toMatchObject({ row: "resistance", value: 2 });
    expect(square?.effects?.[0].spellName).toBeUndefined();
  });

  it("MV-14: un conjuro del bastón de la biblioteca viaja por id y clase, sin pedir el nivel; a mano, como siempre", () => {
    const fireball = { id: 829, name: "Bola de fuego", levels: [{ kind: "CLASS", code: "WIZARD", name: "Mago", level: 3 }] } as unknown as CodexSpell;
    const staff = form({ type: "STAFF", casterLevel: "8", staffSpells: [
      { name: "", level: "", chargesPerUse: "1", componentGp: "", spell: fireball, spellClass: "WIZARD" },
      { name: "Propio", level: "2", chargesPerUse: "2", componentGp: "", spell: null, spellClass: "" },
    ] });
    expect(validateMagicStep("item", staff, STAFF)).toEqual({});
    expect(buildMagicRequest(staff, STAFF)?.staffSpells).toEqual([
      { spellId: 829, spellClass: "WIZARD", chargesPerUse: 1, componentGp: undefined },
      { name: "Propio", level: 2, chargesPerUse: 2, componentGp: undefined },
    ]);
    const noLevel = form({ type: "STAFF", staffSpells: [{ name: "X", level: "", chargesPerUse: "1", componentGp: "", spell: null, spellClass: "" }] });
    expect(validateMagicStep("item", noLevel, STAFF)["staffSpells.0.level"]).toBe("spellLevel");
  });

  it("MV-15: los requisitos que faltan salen de las casillas: los del libro por clave y los otros como cantidad", () => {
    const f = form({ type: "WAND", spell, withCrafter: true, crafterCl: "5", skillBonus: "12",
      metPrereqs: ["p2"], otherPrereqs: [{ name: "Ser enano", met: false }, { name: "Otro", met: true }] });
    expect(buildMagicRequest(f, WAND, { prerequisites: ["p1", "p2", "g1"] })?.crafter).toMatchObject({
      missingRequirements: ["p1", "g1"], missingPrereqs: 1,
    });
    // Sin la lista del libro (o vacía), no se manda missingRequirements.
    expect(buildMagicRequest(f, WAND)?.crafter).not.toHaveProperty("missingRequirements");
    expect(buildMagicRequest(f, WAND, { prerequisites: [] })?.crafter).not.toHaveProperty("missingRequirements");
    // Un diseño guardado con la cantidad vieja se abre con esas filas sin marcar.
    expect(legacyOtherPrereqs("2")).toEqual([{ name: "", met: false }, { name: "", met: false }]);
    expect(legacyOtherPrereqs("0")).toEqual([]);
    expect(legacyOtherPrereqs(undefined)).toEqual([]);
  });

  it("MV-17: cuerpo a cuerpo o a distancia sale del arma (tablas 15-9 y 15-10) y a mano viaja weaponUse", () => {
    const item = (subtype: string, handling: string | null) =>
      ({ head: { id: 1, name: "X" }, subtype: { code: subtype, name: subtype }, handling: handling ? { code: handling, name: handling } : null, properties: [] }) as unknown as CodexItem;
    const lib = (i: CodexItem) => form({ type: "WEAPON", baseSource: "library", baseItem: i });
    expect(weaponUseOf(lib(item("martial", "ranged")))).toBe("RANGED");
    expect(weaponUseOf(lib(item("martial", "1h")))).toBe("MELEE");
    expect(weaponUseOf(lib(item("simple", "light")))).toBe("MELEE");
    expect(weaponUseOf(lib(item("arrow", null)))).toBe("RANGED");
    expect(weaponUseOf(lib(item("exotic", null)))).toBeNull();
    expect(weaponUseOf(form({ type: "ARMOR", baseSource: "library", baseItem: item("heavy", null) }))).toBeNull();

    const manual = form({ type: "WEAPON", baseSource: "manual", baseItemGp: "315", enhancement: "1" });
    expect(weaponUseOf(manual)).toBeNull();
    expect(buildMagicRequest(manual, WEAPON)).not.toHaveProperty("weaponUse");
    expect(weaponUseOf({ ...manual, weaponRange: "RANGED" })).toBe("RANGED");
    expect(buildMagicRequest({ ...manual, weaponRange: "MELEE" }, WEAPON)).toMatchObject({ weaponUse: "MELEE" });
    // La munición es a distancia y el arma doble, cuerpo a cuerpo: no hace falta mandar weaponUse.
    expect(weaponUseOf({ ...manual, ammunition: true, weaponRange: "MELEE" })).toBe("RANGED");
    expect(buildMagicRequest({ ...manual, ammunition: true, weaponRange: "MELEE" }, WEAPON)).not.toHaveProperty("weaponUse");
    expect(weaponUseOf({ ...manual, doubleWeapon: true })).toBe("MELEE");

    const melee = { id: 1, name: "Defensora", bonus: 1, price: null, casterLevel: null, uses: ["MELEE" as const] };
    expect(abilityAllowed(melee, "MELEE")).toBe(true);
    expect(abilityAllowed(melee, "RANGED")).toBe(false);
    expect(abilityAllowed(melee, null)).toBe(true);
    expect(abilityAllowed({ ...melee, uses: null }, "RANGED")).toBe(true);
  });

  it("MV-06: bastón, fabricante, tirada y mejora; el multiplicador propio admite hasta 100", () => {
    const staff = form({ type: "STAFF", staffSpells: [{ name: "", level: "3", chargesPerUse: "6", componentGp: "", spell: null, spellClass: "" }] });
    expect(validateMagicStep("item", staff, STAFF)["staffSpells.0.chargesPerUse"]).toBe("chargesPerUse");
    const crafter = form({ type: "WAND", spell, withCrafter: true, crafterCl: "5", skillBonus: "12", rollMode: "roll", d20: "" });
    expect(validateMagicStep("crafter", { ...crafter, crafterCl: "0" }, WAND).crafterCl).toBe("casterLevel");
    expect(validateMagicStep("conditions", crafter, WAND).d20).toBe("d20");
    // Sin la tirada no hay pedido final, pero la vista previa sí (sin fabricante).
    expect(buildMagicRequest(crafter, WAND)).toBeNull();
    expect(buildMagicRequest(crafter, WAND, { preview: true })).not.toHaveProperty("crafter");
    expect(buildMagicRequest({ ...crafter, d20: "7", rush: true, upgrade: true, upgradeFromGp: "750" }, WAND)).toMatchObject({
      crafter: { casterLevel: 5, hasFeat: true, hasSpell: true, missingPrereqs: 0, skillBonus: 12, d20: 7 },
      rush: true, upgradeFromCp: 75000,
    });
    expect(isCustomFactor("3/2")).toBe(true);
    expect(isCustomFactor("100")).toBe(true);
    expect(isCustomFactor("101")).toBe(false);
    expect(isCustomFactor("0")).toBe(false);
  });

  it("MV-11: metamagia, munición, arma doble y reparación en el pedido", () => {
    const f = form({ type: "SCROLL", spell, metamagic: ["HEIGHTEN_SPELL"], heightenTo: "" });
    const SCROLL = type("SCROLL", "SPELL");
    expect(validateMagicStep("item", f, SCROLL).heightenTo).toBe("heightenTo");
    expect(buildMagicRequest({ ...f, heightenTo: "5" }, SCROLL)).toMatchObject({ metamagic: ["HEIGHTEN_SPELL"], heightenTo: 5 });

    // Munición a mano: el precio es el de una unidad y se marca la munición.
    expect(buildMagicRequest(form({ type: "WEAPON", baseSource: "manual", baseItemGp: "0,05", ammunition: true }), WEAPON))
      .toMatchObject({ baseItemCp: 5, ammunition: true, enhancement: 1 });
    // Arma doble de la biblioteca: se deduce de la propiedad y va el segundo extremo.
    const twoBlade = { head: { id: 77, name: "Espada de dos hojas" }, subtype: null, properties: [{ code: "dbl", name: "Doble" }] } as unknown as CodexItem;
    const dbl = form({ type: "WEAPON", baseItem: twoBlade, enhancement: "0", secondEnhancement: "1" });
    expect(validateMagicStep("item", dbl, WEAPON)).toEqual({});
    expect(buildMagicRequest(dbl, WEAPON)).toMatchObject({ baseItemId: 77, enhancement: 0, secondEnhancement: 1, secondAbilityIds: [] });
    expect(buildMagicRequest(dbl, WEAPON)?.doubleWeapon).toBeUndefined();
    expect(validateMagicStep("item", { ...dbl, secondEnhancement: "0", secondAbilityIds: [3] }, WEAPON).secondEnhancement)
      .toBe("abilityNeedsEnhancement");

    // Reparar: sin fabricante, prisa ni mejora, aunque estén cargados.
    const repair = buildMagicRequest(form({
      type: "WAND", spell, repair: true, rush: true, upgrade: true, upgradeFromGp: "", withCrafter: true, crafterCl: "",
    }), WAND);
    expect(repair).toEqual({
      edition: "PF1E", type: "WAND", casterLevel: undefined, spellId: 829, componentGp: undefined,
      repair: true, adventuring: false, distracted: false,
    });
  });
});
