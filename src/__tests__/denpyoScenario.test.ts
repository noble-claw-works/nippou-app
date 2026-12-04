// =====================================================
// denpyoScenario.test.ts — テスターのテストデータ伝票 No.001〜016 の代表シナリオ (#305 H)
//  伝票は「既存案件の進捗報告」を含む。001→002→003 / 013→014 は同一案件への進捗適用であり、案件は増えない。
// =====================================================
import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "../store";
import { collectContractorIds } from "../utils/householdContractors";
import { findActiveOpportunityHints } from "../utils/activeOpportunityHint";
import type { Opportunity, ProposalProduct } from "../types";

const st = () => useAppStore.getState();
const get = (id: string) => st().opportunities.find((o) => o.id === id)!;

function prod(id: string, insurer: string, insurerId: string, extra: Partial<ProposalProduct> = {}): ProposalProduct {
  return {
    id,
    productCategory: "life",
    productName: "商品" + id,
    insurer,
    insurerId,
    insuredPersonId: "p_head",
    monthlyPremium: 5000,
    memo: "",
    milestones: {},
    ...extra,
  };
}

function newOpp(products: ProposalProduct[], extra: Partial<Opportunity> = {}): Opportunity {
  const o = st().addOpportunity({
    householdId: "hh1",
    ownerId: "u1",
    title: "伝票案件",
    stage: "first_consult",
    status: "open",
    targetPersonIds: ["p_head"],
    productCategories: ["life"],
    proposalProducts: products,
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: "",
    ...extra,
  } as never);
  // 伝票の日付で検証するため、作成時の自動日付を消す
  useAppStore.setState({
    opportunities: st().opportunities.map((x) =>
      x.id === o.id ? { ...x, milestones: {}, proposalProducts: products } : x,
    ),
  });
  return get(o.id);
}

function report(oppId: string, date: string, reached: Record<string, boolean>, extra = {}) {
  const r = st().addOppActivityReport({
    opportunityId: oppId,
    userId: "u1",
    reportDate: date,
    activityType: "visit",
    summary: "伝票",
    reachedMilestones: reached,
    ...extra,
  } as never);
  return st().syncOppReportToNippou(r.id);
}

beforeEach(() => {
  useAppStore.setState({ opportunities: [], reports: [], oppActivityReports: [], currentUserId: "u1", currentRole: "general" });
});

describe("伝票 No.001→002→003（初回相談→提案→修正・3商品）", () => {
  it("同一案件に進捗が適用され、案件は増えず、ステージ・日付・履歴が進む", () => {
    const o = newOpp([
      prod("fwd", "FWD生命", "ic_16"),
      prod("zur", "チューリッヒ生命", "ic_17"),
      prod("met", "メットライフ生命保険", "ic_15"),
    ]);
    report(o.id, "2026-11-10", { firstConsult: true });
    expect(get(o.id).stage).toBe("first_consult");
    report(o.id, "2026-11-17", { proposal: true });
    expect(get(o.id).stage).toBe("proposed");
    report(o.id, "2026-11-24", { revision: true });
    const a = get(o.id);
    expect(st().opportunities.length).toBe(1);
    expect(a.stage).toBe("revising");
    expect(a.milestones).toMatchObject({ firstConsultDate: "2026-11-10", proposalDate: "2026-11-17", revisionDate: "2026-11-24" });
    for (const p of a.proposalProducts) {
      expect(p.milestones).toMatchObject({ firstConsultDate: "2026-11-10", proposalDate: "2026-11-17", revisionDate: "2026-11-24" });
    }
    expect(a.stageHistory.map((h) => h.stage).slice(-2)).toEqual(["proposed", "revising"]);
    expect(a.stageHistory.every((h) => h.changedAt.length > 0)).toBe(true);
  });
});

describe("伝票 No.007〜009（保険料空欄の下書き商品）", () => {
  it("保険料が空欄の下書き商品を持つ案件でも進捗報告でステージが進む", () => {
    const o = newOpp([
      prod("d1", "FWD生命", "ic_16", { monthlyPremium: undefined as never, isDraft: true }),
      prod("d2", "チューリッヒ生命", "ic_17", { monthlyPremium: undefined as never, isDraft: true }),
    ]);
    report(o.id, "2026-11-12", { firstConsult: true, proposal: true });
    const a = get(o.id);
    expect(a.stage).toBe("proposed");
    expect(a.proposalProducts.every((p) => p.isDraft && p.milestones?.proposalDate === "2026-11-12")).toBe(true);
  });
});

describe("伝票 No.013→014（同日 初回相談+提案、一時払、→契約予定）", () => {
  it("同日の初回相談+提案が1回で反映され、「ステージを変更」で契約予定へ進む（案件は増えない）", () => {
    const o = newOpp([
      prod("lump", "FWD生命", "ic_16", { paymentMode: "lump", lumpSumPremium: 2000000, firstYearCommission: 76000 }),
    ]);
    report(o.id, "2026-11-20", { firstConsult: true, proposal: true });
    expect(get(o.id).stage).toBe("proposed");
    expect(get(o.id).milestones).toMatchObject({ firstConsultDate: "2026-11-20", proposalDate: "2026-11-20" });
    st().changeOpportunityStage(o.id, "contract_pending");
    const a = get(o.id);
    expect(st().opportunities.length).toBe(1);
    expect(a.stage).toBe("contract_pending");
    expect(a.proposalProducts[0].lumpSumPremium).toBe(2000000);
    expect(a.proposalProducts[0].firstYearCommission).toBe(76000);
    expect(a.proposalProducts[0].milestones?.applicationDate).toBeTruthy();
  });
});

describe("伝票 No.015（チャネル=既存顧客、チューリッヒ生命 医療）", () => {
  it("商品・チャネルがそのまま保持される", () => {
    const o = newOpp(
      [prod("z", "チューリッヒ生命", "ic_17", { monthlyPremium: 3995, annualPremium: 55369, paymentMode: "annual" })],
      { channelId: "ch_existing_customer" } as never,
    );
    expect(get(o.id).proposalProducts[0]).toMatchObject({ insurerId: "ic_17", monthlyPremium: 3995, annualPremium: 55369 });
  });
});

describe("伝票 No.016（世帯主でない渥美伸子が契約者）", () => {
  it("契約者IDに伸子が含まれ（G6）、同世帯の進行中案件として案内される（e）", () => {
    const o = newOpp([prod("n", "チューリッヒ生命", "ic_17", { contractorPersonId: "p_nobuko", insuredPersonId: "p_nobuko" })]);
    expect(collectContractorIds(st().opportunities, "hh1").has("p_nobuko")).toBe(true);
    expect(collectContractorIds(st().opportunities, "other").size).toBe(0);
    const hints = findActiveOpportunityHints(st().opportunities, "hh1", {
      targetPersonIds: ["p_nobuko"],
      insurers: [{ insurerId: "ic_17" }],
    });
    expect(hints.length).toBe(1);
    expect(hints[0].opp.id).toBe(o.id);
    expect(hints[0].highlight).toBe(true);
  });
});
