// productDates305.test.tsx — 商品ごとの契約予定日・契約日・成立日（#305 2026-12-21）
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import type { Opportunity, ProposalProduct } from "../types";
import { effectiveStage } from "../utils/opportunityStage";
import { moveOppContractDatesToProducts, oppProductDate, unifyInceptionDate } from "../utils/productDates";
import { migrateOpportunityStage } from "../utils/migrations/opportunityStage";
import { StageDatesPanel } from "../components/opportunity/StageDatesPanel";
import { ProposalProductFormFields } from "../components/opportunity/ProposalProductFormFields";
import { ProductDatesSummary } from "../components/opportunity/ProductDatesSummary";
import { OPPORTUNITIES } from "../data/seed/opportunities";
import { ProductsTab } from "../pages/OpportunityDetailPage/ProductsTab";
import { OPP_DATA_1_3 } from "../data/seed/opportunities-1";
import { OPP_DATA_4_5 } from "../data/seed/opportunities-2";
import { OPP_DATA_6_8 } from "../data/seed/opportunities-3";
import { OPP_DATA_9_DEMO1 } from "../data/seed/opportunities-4";
import { OPP_DATA_MYWORK_DUMMY } from "../data/seed/opportunities-mywork";
import { buildSalesContractRaws } from "../features/salesPerf/lib/contractAdapter";

const pp = (id: string, milestones?: ProposalProduct["milestones"]): ProposalProduct => ({
  id, productCategory: "life", productName: id, insurer: "A", insuredPersonId: "p1",
  monthlyPremium: 1000, memo: "", milestones,
});
const opp = (o: Partial<Opportunity>): Opportunity => ({
  id: "o1", householdId: "c1", ownerId: "u1", title: "t", stage: "proposed", status: "open",
  targetPersonIds: ["p1"], productCategories: ["life"], proposalProducts: [],
  needsAnalysisDone: false, illustrationProvided: false, tags: [], memo: "",
  createdAt: "2026-01-01", updatedAt: "2026-01-01", ...o,
} as Opportunity);
const base = { firstConsultDate: "2026-07-01", proposalDate: "2026-07-20" };

describe("ステージ判定（商品の日付・失注優先）", () => {
  it("契約予定日のみ → 契約予定 / 契約日 → 契約 / 成立日 → 成立（全商品が同じ段階のとき）", () => {
    const mk = (extra: object) => opp({ milestones: base, proposalProducts: [pp("a", { ...base, ...extra }), pp("b", { ...base, ...extra })] });
    expect(effectiveStage(mk({ applicationDate: "2026-08-01" }))).toBe("contract_pending");
    expect(effectiveStage(mk({ contractDate: "2026-08-02" }))).toBe("contract");
    expect(effectiveStage(mk({ establishedDate: "2026-08-03" }))).toBe("issued");
  });
  it("主上確定 2026-12-22: 一部の商品だけ進んでも、段階は一番進んでいない商品に合わせる", () => {
    const mk = (extra: object) => opp({ milestones: base, proposalProducts: [pp("a", { ...base, ...extra }), pp("b", base)] });
    expect(effectiveStage(mk({ applicationDate: "2026-08-01" }))).toBe("proposed");
    expect(effectiveStage(mk({ contractDate: "2026-08-02" }))).toBe("proposed");
    expect(effectiveStage(mk({ establishedDate: "2026-08-03" }))).toBe("proposed");
  });
  it("全商品に成立日 → 成立（WP-A）", () => {
    const all = opp({ milestones: base, proposalProducts: [pp("a", { ...base, establishedDate: "2026-08-03" }), pp("b", { ...base, establishedDate: "2026-08-04" })] });
    expect(effectiveStage(all)).toBe("issued");
  });
  it("日付が無ければ提案のまま", () => {
    expect(effectiveStage(opp({ milestones: base, proposalProducts: [pp("a", base)] }))).toBe("proposed");
  });
  it("失注日が最優先", () => {
    const o = opp({ milestones: { ...base, lostDate: "2026-09-01" }, proposalProducts: [pp("a", { ...base, establishedDate: "2026-08-03" })] });
    expect(effectiveStage(o)).toBe("lost");
  });
});

describe("移行（案件単位の3日付 → 全商品）", () => {
  const legacy = opp({
    milestones: { ...base, applicationDate: "2026-08-01", contractDate: "2026-08-10", establishedDate: "2026-08-20" },
    proposalProducts: [pp("a"), pp("b", { applicationDate: "2026-09-01" }), { ...pp("c"), stage: "lost" }],
  });
  it("商品の空欄へ移し、案件側から外す（商品の既存値は守る・失注商品は対象外）", () => {
    const o = migrateOpportunityStage(legacy);
    expect(o.milestones?.contractDate).toBeUndefined();
    expect(o.milestones?.applicationDate).toBeUndefined();
    expect(o.milestones?.establishedDate).toBeUndefined();
    expect(o.milestones?.proposalDate).toBe("2026-07-20");
    expect(o.proposalProducts[0].milestones).toMatchObject({ applicationDate: "2026-08-01", contractDate: "2026-08-10", establishedDate: "2026-08-20" });
    expect(o.proposalProducts[1].milestones?.applicationDate).toBe("2026-09-01");
    expect(o.proposalProducts[1].milestones?.contractDate).toBe("2026-08-10");
    expect(o.proposalProducts[2].milestones).toBeUndefined();
    expect(moveOppContractDatesToProducts(o)).toBe(o); // 冪等
  });
  it("集計用の代表日付は移行前後で同じ", () => {
    const o = migrateOpportunityStage(legacy);
    expect(oppProductDate(o, "contractDate")).toBe(oppProductDate(legacy, "contractDate"));
    expect(oppProductDate(o, "establishedDate")).toBe("2026-08-20");
  });
  it("seed に案件単位の3日付が残っていない", () => {
    for (const o of OPPORTUNITIES) {
      expect(o.milestones?.contractDate).toBeUndefined();
      expect(o.milestones?.establishedDate).toBeUndefined();
      expect(o.milestones?.applicationDate).toBeUndefined();
    }
  });
});

describe("集計（ダッシュボード・営業実績の元データ）は移行前後で変わらない", () => {
  it("seed 原本と移行後で SalesContractRaw が一致する", () => {
    // 読込時正規化（始期日→成立日）を原本にも適用して比較する
    const legacy = [...OPP_DATA_1_3, ...OPP_DATA_4_5, ...OPP_DATA_6_8, ...OPP_DATA_9_DEMO1, ...OPP_DATA_MYWORK_DUMMY].map(unifyInceptionDate);
    const ctx = { fiscalYear: 2026, users: [], teams: [] };
    expect(buildSalesContractRaws(OPPORTUNITIES, [], ctx)).toEqual(buildSalesContractRaws(legacy, [], ctx));
  });
});

describe("画面", () => {
  it("案件の各段の日付に契約3行が無く、失注日がある", () => {
    render(createElement(StageDatesPanel, { opp: opp({ milestones: base }), onChange: () => {} }));
    for (const t of ["契約予定日", "契約日", "成立日"]) expect(screen.queryByText(t)).toBeNull();
    for (const t of ["初回相談日", "提案日", "失注日"]) expect(screen.getByText(t)).toBeTruthy();
  });
  it("商品フォームで3日付をラベル付きで入力でき、onChange に載る", () => {
    let last: Record<string, unknown> = {};
    const form = { ...pp("x"), milestones: undefined } as unknown as ProposalProduct;
    render(createElement(ProposalProductFormFields as never, {
      value: form, onChange: (_k: string, v: Record<string, unknown>) => { last = v; }, errors: {}, householdId: "c1", datalistId: "dl",
    }));
    for (const [label, key] of [["契約予定日", "applicationDate"], ["契約日", "contractDate"], ["成立日", "establishedDate"]]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: "2026-12-24" } });
      expect(last[key]).toBe("2026-12-24");
    }
  });
  it("商品の日付が表示される", () => {
    render(createElement(ProductDatesSummary, { pp: pp("z", { contractDate: "2026-12-01" }) }));
    expect(screen.getByTestId("pp-date-contractDate").textContent).toContain("2026/12/01");
  });
  it("商品タブに「反映方法」が出ない", () => {
    expect(typeof ProductsTab).toBe("function");
    expect(ProductsTab.toString()).not.toContain("ReflectionControl");
  });
});
