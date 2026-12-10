import { describe, expect, it } from "vitest";
import { summary, wallet } from "@/test/treasuryFixtures";
import { availableModes, buildRequest, buildTheftRequest, theftTargets, transferSources, transferTargets, type OperationForm } from "./operations";

const form = (over: Partial<OperationForm>): OperationForm => ({
  mode: "DEPOSIT", coins: {}, otherWalletId: null, exchangeFrom: "PO", exchangeTo: "PC", exchangeAmount: "", description: "", ...over,
});

// TF-10..18 (tesorería, Etapa C y robos)
describe("operaciones de la tesorería", () => {
  const mine = wallet({ id: 1, mine: true, canOperate: true, canTransferOut: true, canEditVisibility: true, canSeeHistory: true });
  const other = wallet({ id: 2, characterName: "Tobías", balance: null });
  const fund = wallet({ id: 3, kind: "ENTITY", characterId: null, characterName: null, name: "Fondo común", visibility: "PARTY", canDepositFromMine: true, canWithdrawToMine: true, canTransferOut: true, canSeeHistory: true });

  it("TF-10: el jugador opera su monedero; el de otro, no", () => {
    const s = summary({ characterWallets: [mine, other], transferTargets: [{ walletId: 1, kind: "CHARACTER", label: "Brena", mine: true }] });
    expect(availableModes(mine, s)).toEqual(["DEPOSIT", "WITHDRAWAL", "EXCHANGE"]);
    expect(availableModes(other, s)).toEqual([]);
  });

  it("TF-11: el jugador aporta a un fondo y saca de él solo con sus monederos", () => {
    const s = summary({
      characterWallets: [mine, other],
      entityWallets: [fund],
      transferTargets: [
        { walletId: 1, kind: "CHARACTER", label: "Brena", mine: true },
        { walletId: 3, kind: "ENTITY", label: "Fondo común", mine: false },
      ],
    });
    expect(transferSources(fund, s)).toEqual([{ walletId: 1, label: "Brena" }]);
    expect(transferTargets(fund, s)).toEqual([{ walletId: 1, label: "Brena" }]);
    expect(transferSources(mine, s)).toEqual([{ walletId: 3, label: "Fondo común" }]);
    expect(availableModes(fund, s)).toEqual(["TRANSFER_OUT", "TRANSFER_IN"]);
  });

  it("TF-12: el director tiene además los ajustes y el robo", () => {
    const dmWallet = wallet({ id: 2, canOperate: true, canTransferOut: true });
    const s = summary({ viewerIsDm: true, characterWallets: [mine, dmWallet], transferTargets: [{ walletId: 1, kind: "CHARACTER", label: "Brena", mine: false }] });
    expect(availableModes(dmWallet, s)).toEqual(["DEPOSIT", "WITHDRAWAL", "EXCHANGE", "TRANSFER_OUT", "TRANSFER_IN", "ADJUST_ADD", "ADJUST_REMOVE", "THEFT"]);
  });

  it("TF-13: ni la campaña archivada ni un monedero congelado ofrecen operaciones", () => {
    expect(availableModes(mine, summary({ readOnly: true, characterWallets: [mine] }))).toEqual([]);
    expect(availableModes({ ...mine, frozen: true }, summary({ viewerIsDm: true }))).toEqual([]);
  });

  it("TF-14: arma cada pedido con el origen y el destino que espera el backend", () => {
    const c = { coins: { po: "175,5", pc: " " } };
    expect(buildRequest(1, form({ ...c, mode: "DEPOSIT" }))).toEqual({ type: "DEPOSIT", targetWalletId: 1, coins: { po: "175,5" }, description: undefined });
    expect(buildRequest(1, form({ ...c, mode: "WITHDRAWAL", description: " posada " }))).toMatchObject({ type: "WITHDRAWAL", sourceWalletId: 1, description: "posada" });
    expect(buildRequest(1, form({ ...c, mode: "TRANSFER_OUT", otherWalletId: 3 }))).toMatchObject({ type: "TRANSFER", sourceWalletId: 1, targetWalletId: 3 });
    expect(buildRequest(1, form({ ...c, mode: "TRANSFER_IN", otherWalletId: 3 }))).toMatchObject({ type: "TRANSFER", sourceWalletId: 3, targetWalletId: 1 });
    expect(buildRequest(1, form({ ...c, mode: "ADJUST_ADD" }))).toMatchObject({ type: "ADJUSTMENT", targetWalletId: 1 });
    expect(buildRequest(1, form({ ...c, mode: "ADJUST_REMOVE" }))).toMatchObject({ type: "ADJUSTMENT", sourceWalletId: 1 });
  });

  it("TF-15: sin cantidad, con errores o sin el otro monedero no hay pedido", () => {
    expect(buildRequest(1, form({ coins: { po: "0" } }))).toBeNull();
    expect(buildRequest(1, form({ coins: { po: "1,555" } }))).toBeNull();
    expect(buildRequest(1, form({ mode: "TRANSFER_OUT", coins: { po: "1" } }))).toBeNull();
  });

  it("TF-16: el cambio de monedas usa monedas distintas y una cantidad entera (o todas)", () => {
    expect(buildRequest(1, form({ mode: "EXCHANGE" }))).toMatchObject({ type: "EXCHANGE", sourceWalletId: 1, exchangeFrom: "PO", exchangeTo: "PC", exchangeAmount: undefined });
    expect(buildRequest(1, form({ mode: "EXCHANGE", exchangeAmount: "12" }))).toMatchObject({ exchangeAmount: "12" });
    expect(buildRequest(1, form({ mode: "EXCHANGE", exchangeAmount: "1,5" }))).toBeNull();
    expect(buildRequest(1, form({ mode: "EXCHANGE", exchangeAmount: "0" }))).toBeNull();
    expect(buildRequest(1, form({ mode: "EXCHANGE", exchangeTo: "PO" }))).toBeNull();
  });

  it("TF-17: solo el director roba, y solo a un personaje con monedas", () => {
    const victim = wallet({ id: 1, canOperate: true });
    const empty = wallet({ id: 4, canOperate: true, balance: { pt: 0, po: 0, pp: 0, pc: 0, totalCp: 0 } });
    const dm = summary({ viewerIsDm: true, characterWallets: [victim, empty], entityWallets: [fund] });
    expect(availableModes(victim, dm)).toContain("THEFT");
    expect(availableModes(empty, dm)).not.toContain("THEFT");
    expect(availableModes(fund, dm)).not.toContain("THEFT");
    expect(availableModes(mine, summary({ characterWallets: [mine] }))).not.toContain("THEFT");
    // Los destinos: primero los PNJ, después los fondos y los demás personajes.
    const npc = wallet({ id: 5, npc: true, characterName: "Prestamista", playerUsername: null });
    expect(theftTargets(victim, summary({ viewerIsDm: true, characterWallets: [victim, other, npc], entityWallets: [fund] })).map((o) => o.label))
      .toEqual(["Prestamista", "Fondo común", "Tobías"]);
  });

  it("TF-18: arma el pedido del robo, con o sin tirada", () => {
    const base = { coins: { po: "3" }, targetWalletId: 5, description: " carterista " };
    expect(buildTheftRequest(1, { ...base, roll: null })).toEqual({
      type: "THEFT", sourceWalletId: 1, targetWalletId: 5, coins: { po: "3" }, description: "carterista", perception: undefined,
    });
    expect(buildTheftRequest(1, { ...base, targetWalletId: null, roll: { dc: "15", result: "12" } }))
      .toMatchObject({ targetWalletId: undefined, perception: { dc: 15, result: 12 } });
    expect(buildTheftRequest(1, { ...base, roll: { dc: "15", result: "" } })).toBeNull();
    expect(buildTheftRequest(1, { ...base, roll: { dc: "1000", result: "3" } })).toBeNull();
    expect(buildTheftRequest(1, { ...base, coins: {}, roll: null })).toBeNull();
  });
});
