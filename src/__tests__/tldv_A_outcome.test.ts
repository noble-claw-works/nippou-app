// WP-A: 成約判定の一本化（AT-OPP-5/6, AT-2-4先取り, lost優先, 旧データ）
import { describe, it, expect } from "vitest";
import type { Opportunity, ProposalProduct } from "../types";
import { opportunityOutcome } from "../utils/opportunityOutcome";
import { unifyInceptionDate } from "../utils/productDates";
import { isActiveOpp, tabOf } from "../utils/opportunityStage";
import { currentStage } from "../utils/currentStage";
import { TLDV_PROVISIONAL } from "../config/tldvProvisional";

const D = "2026-12-01";

function prod(id: string, ms?: ProposalProduct["milestones"], category: ProposalProduct["productCategory"] = "life"): ProposalProduct {
  return {
    id, productCategory: category, productName: "商品" + id, insurer: "X",
    insuredPersonId: "p1", monthlyPremium: 1000, memo: "",
    ...(ms ? { milestones: ms } : {}),
  };
}

function opp(products: ProposalProduct[], extra: Partial<Opportunity> = {}): Opportunity {
  return {
    id: "o1", householdId: "c1", ownerId: "u1", title: "t", stage: "first_consult", status: "open",
    targetPersonIds: ["p1"], productCategories: ["life"], proposalProducts: products,
    needsAnalysisDone: false, illustrationProvided: false, tags: [], memo: "",
    stageHistory: [], createdAt: D, updatedAt: D, ...extra,
  } as unknown as Opportunity;
}

describe("tldv_A_outcome 成約判定", () => {
  it("AT-OPP-5: 2商品のうち1つだけ成立 → 商談中のまま（Q1主上確定）・段階は一番進んでいない商品（契約）", () => {
    expect(TLDV_PROVISIONAL.partialEstablishedOutcome).toBe("open");
    const o = opp([prod("a", { establishedDate: D }), prod("b", { contractDate: D })]);
    expect(opportunityOutcome(o)).toBe("open");
    expect(isActiveOpp(o)).toBe(true);
    expect(currentStage(o)).toBe("contract");
  });

  it("Q1確定: 部分成立では段階が一番進んでいない商品に合わせる（提案中の商品が残れば提案中側）", () => {
    const o = opp([prod("a", { establishedDate: D }), prod("b", { proposalDate: D })], { milestones: { proposalDate: D } });
    expect(opportunityOutcome(o)).toBe("open");
    expect(currentStage(o)).toBe("proposed");
  });

  it("Q1確定: 失注商品は段階判定に含めない（残り全部成立なら成約）", () => {
    const lostP = { ...prod("c"), stage: "lost" } as ProposalProduct;
    const o = opp([prod("a", { establishedDate: D }), lostP]);
    expect(opportunityOutcome(o)).toBe("won");
    const o2 = opp([prod("a", { contractDate: D }), lostP, prod("b", { establishedDate: D })]);
    expect(opportunityOutcome(o2)).toBe("open");
    expect(currentStage(o2)).toBe("contract");
  });

  it("AT-OPP-6: 全商品成立 → 成約・成立タブ", () => {
    const o = opp([prod("a", { establishedDate: D }), prod("b", { establishedDate: D })]);
    expect(opportunityOutcome(o)).toBe("won");
    expect(isActiveOpp(o)).toBe(false);
    expect(tabOf(o)).toBe("issued");
  });

  it("AT-2-4先取り: 損保商品の成立日（始期日表示）のみで成約", () => {
    const o = opp([prod("a", { establishedDate: D }, "auto")]);
    expect(opportunityOutcome(o)).toBe("won");
  });

  it("商品0件の旧案件: milestones の成立日/始期日で成約", () => {
    expect(opportunityOutcome(opp([], { milestones: { establishedDate: D } }))).toBe("won");
    // 旧 inceptionDate だけのデータは読込時の正規化で establishedDate に移り、成約になる
    expect(opportunityOutcome(unifyInceptionDate(opp([], { milestones: { inceptionDate: D } })))).toBe("won");
    // 正規化前の生データは establishedDate だけを見るので成約にしない
    expect(opportunityOutcome(opp([], { milestones: { inceptionDate: D } }))).toBe("open");
    expect(opportunityOutcome(opp([]))).toBe("open");
  });

  it("lost 優先: 失注日あり＋成立日あり → lost", () => {
    const o = opp([prod("a", { establishedDate: D })], { milestones: { lostDate: D } });
    expect(opportunityOutcome(o)).toBe("lost");
  });
});
