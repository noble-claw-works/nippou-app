import { describe, it, expect } from "vitest";
import { contractorDisplayName, insuredDisplayName } from "../utils/proposalPartyName";
import { opportunityContractorName, opportunityPartySummary } from "../utils/opportunityContractor";

const persons = [{ id: "p1", name: "伊藤 和子" }];

describe("W10c R1: 世帯外の契約者は personId より優先して表示する", () => {
  const pp = { contractorPersonId: "p1", contractorExternal: { name: "架空 太郎", relation: "知人" }, insuredPersonId: "p1", insuredExternal: { name: "架空 花子" } };
  it("提案商品の契約者・被保険者", () => {
    expect(contractorDisplayName(pp, persons)).toBe("架空 太郎（世帯外・知人）");
    expect(insuredDisplayName(pp, persons)).toBe("架空 花子（世帯外）");
  });
  it("一覧の契約者・要約も同じ表示", () => {
    const opp = { contractorPersonId: "p1", proposalProducts: [pp] } as never;
    expect(opportunityContractorName(opp, persons)).toBe("架空 太郎（世帯外・知人）");
    expect(opportunityPartySummary(opp, persons).contractor).toBe("架空 太郎（世帯外・知人）");
  });
  it("世帯外の氏名が空なら personId で引く", () => {
    expect(contractorDisplayName({ contractorPersonId: "p1", contractorExternal: { name: " " } }, persons)).toBe("伊藤 和子");
  });
});
