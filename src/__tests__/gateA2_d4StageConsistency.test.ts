// =====================================================
// gateA2_d4StageConsistency.test.ts — D-4: 商談一覧と案件詳細のステージ一致（再読込込み）
// 再現: 004 新規（初回相談）→ 005 詳細「ステージを変更」で提案（今日付）→ 006 日報で局面「修正」報告日 05/11
// =====================================================
import { describe, it, expect } from "vitest";
import { format } from "date-fns";
import { useAppStore } from "../store";
import { tabOf } from "../utils/opportunityStage";
import { currentStage } from "../utils/currentStage";
import type { Opportunity } from "../types";

const TODAY = format(new Date(), "yyyy-MM-dd");
const REPORT_DATE = "2026-05-11";

function makeOpp(title: string): Opportunity {
  return useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title,
    stage: "first_consult",
    status: "open",
    targetPersonIds: ["p1"],
    productCategories: ["life"],
    milestones: { firstConsultDate: TODAY },
    proposalProducts: [
      {
        id: "p-" + title,
        productCategory: "life",
        productName: "商品",
        insurer: "FWD生命",
        insurerId: "ic_16",
        insuredPersonId: "p1",
        monthlyPremium: 1000,
        memo: "",
        milestones: { firstConsultDate: TODAY },
      },
    ],
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: "",
  });
}

/** localStorage から読み直した案件（再読込相当） */
function reloaded(id: string): Opportunity {
  const raw = window.localStorage.getItem("nippou.opportunities.v2");
  const list = JSON.parse(raw ?? "[]") as Opportunity[];
  return list.find((o) => o.id === id)!;
}

function detailStage(id: string) {
  return useAppStore.getState().opportunities.find((o) => o.id === id)!.stage;
}

describe("D-4 一覧と詳細のステージ一致", () => {
  it("理菜手順: 提案（今日・ステージ変更）→ 修正（過去日 05/11・日報）でも一覧=詳細=修正", () => {
    const opp = makeOpp("理菜");
    const apply = useAppStore.getState().applyOpportunityProgress;
    apply(opp.id, { source: "stage_selector", date: TODAY, userId: "u1", targetStage: "proposed" });
    apply(opp.id, {
      source: "activity_report",
      date: REPORT_DATE,
      userId: "u1",
      reachedMilestones: { revision: true },
      sourceReportId: "r-006",
    });
    const live = useAppStore.getState().opportunities.find((o) => o.id === opp.id)!;
    expect(detailStage(opp.id)).toBe("revising");
    expect(tabOf(live)).toBe("revising");
    expect(currentStage(live)).toBe("revising");
    // 再読込後も一致
    const r = reloaded(opp.id);
    expect(r.stage).toBe("revising");
    expect(tabOf(r)).toBe("revising");
    // FC日（カード）も同じ source
    expect(r.milestones?.firstConsultDate).toBe(TODAY);
  });

  it("佑太手順: 日報で提案 → ステージ変更で修正（順序どおり）も一致", () => {
    const opp = makeOpp("佑太");
    const apply = useAppStore.getState().applyOpportunityProgress;
    apply(opp.id, {
      source: "activity_report",
      date: "2026-04-20",
      userId: "u1",
      reachedMilestones: { proposal: true },
      sourceReportId: "r-002",
    });
    apply(opp.id, { source: "stage_selector", date: TODAY, userId: "u1", targetStage: "revising" });
    const r = reloaded(opp.id);
    expect(detailStage(opp.id)).toBe("revising");
    expect(tabOf(r)).toBe("revising");
  });

  it("修正後に同じ日報を再保存しても段は変わらない（現在段から判定）", () => {
    const opp = makeOpp("理菜2");
    const apply = useAppStore.getState().applyOpportunityProgress;
    apply(opp.id, { source: "stage_selector", date: TODAY, userId: "u1", targetStage: "proposed" });
    const input = {
      source: "activity_report" as const,
      date: REPORT_DATE,
      userId: "u1",
      reachedMilestones: { revision: true },
      sourceReportId: "r-006b",
    };
    apply(opp.id, input);
    const again = apply(opp.id, input);
    expect(again?.stageChange).toBeNull();
    expect(tabOf(reloaded(opp.id))).toBe("revising");
  });
});
