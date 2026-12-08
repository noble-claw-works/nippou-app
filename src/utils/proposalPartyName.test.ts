import { describe, it, expect } from "vitest";
import { externalPartyLabel, contractorDisplayName, insuredDisplayName } from "./proposalPartyName";
import { validateProposalProduct, emptyProposalProduct } from "../components/opportunity/proposalProductMeta";
import { buildNewPolicyFromProduct } from "./reflectionPolicyFactory";

const persons = [{ id: "p1", name: "山田花子" }];

describe("世帯外の契約者/被保険者 (W10)", () => {
  it("表示名", () => {
    expect(externalPartyLabel({ name: "山田太郎" })).toBe("山田太郎（世帯外）");
    expect(externalPartyLabel({ name: "山田太郎", relation: "別居の父" })).toBe("山田太郎（世帯外・別居の父）");
    expect(externalPartyLabel({ name: " " })).toBe("");
  });
  it("Person 優先・無ければ External", () => {
    expect(contractorDisplayName({ contractorPersonId: "p1" }, persons)).toBe("山田花子");
    expect(contractorDisplayName({ contractorExternal: { name: "A" } }, persons)).toBe("A（世帯外）");
    expect(insuredDisplayName({ insuredPersonId: "", insuredExternal: { name: "B" } }, persons)).toBe("B（世帯外）");
  });
  it("検証: 世帯外は氏名必須、氏名があれば契約者未選択でも通る", () => {
    const base = { ...emptyProposalProduct(), productName: "x", insurer: "y", monthlyPremium: 1000 };
    const bad = validateProposalProduct({ ...base, contractorExternal: { name: "" } } as never, {});
    expect(bad.contractorPersonId).toBeTruthy();
    const ok = validateProposalProduct({ ...base, contractorExternal: { name: "山田" } } as never, {});
    expect(ok.contractorPersonId).toBeUndefined();
    const bad2 = validateProposalProduct({ ...base, contractorPersonId: "p1", insuredExternal: { name: "" } } as never, {});
    expect(bad2.insuredPersonId).toBeTruthy();
  });
  it("契約反映で External を引き継ぐ", () => {
    const opp = { householdId: "h", targetPersonIds: ["p1"] } as never;
    const pp = { id: "1", productName: "n", insurer: "i", productCategory: "life", monthlyPremium: 1, insuredPersonId: "", insuredExternal: { name: "子" }, contractorExternal: { name: "親", relation: "父" } } as never;
    let n = 0;
    const policy = buildNewPolicyFromProduct(opp, pp, "u", new Date().toISOString(), () => "id" + n++);
    expect(policy.contractorPersonId).toBe("");
    expect(policy.contractorExternal?.name).toBe("親");
    expect(policy.insuredExternal?.name).toBe("子");
    expect(policy.insuredPersonIds).toEqual([]);
  });
});
