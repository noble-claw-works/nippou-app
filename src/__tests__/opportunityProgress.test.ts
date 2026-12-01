// =====================================================
// opportunityProgress.test.ts — #305 H1/H2 共通関数の等価性・冪等・前進のみ
// =====================================================
import { describe, it, expect, beforeEach } from "vitest";
import { format } from "date-fns";
import { useAppStore } from "../store";
import { computeOpportunityProgress } from "../utils/opportunityProgress";
import type { Opportunity, ProposalProduct } from "../types";

const TODAY = format(new Date(), "yyyy-MM-dd");

function product(id: string, ms?: Opportunity["milestones"], stage?: ProposalProduct["stage"]): ProposalProduct {
  return {
    id,
    productCategory: "life",
    productName: "商品" + id,
    insurer: "FWD生命",
    insurerId: "ic_16",
    insuredPersonId: "p1",
    monthlyPremium: 1000,
    memo: "",
    ...(ms ? { milestones: ms } : {}),
    ...(stage ? { stage } : {}),
  };
}

function makeOpp(): Opportunity {
  return useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: "進捗テスト",
    stage: "first_consult",
    status: "open",
    targetPersonIds: ["p1"],
    productCategories: ["life"],
    proposalProducts: [
      product("a", { firstConsultDate: TODAY }),
      product("b", { firstConsultDate: TODAY }),
      product("c"),
      product("d", { firstConsultDate: TODAY }, "lost"),
    ],
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: "",
  });
}

function get(id: string) {
  return useAppStore.getState().opportunities.find((o) => o.id === id)!;
}

function snap(id: string) {
  const o = get(id);
  const blocks = useAppStore
    .getState()
    .reports.flatMap((r) => r.blocks)
    .filter((b) => b.opportunityId === id && b.title.startsWith("ステージ変更"))
    .map((b) => b.title);
  return {
    stage: o.stage,
    status: o.status,
    milestones: o.milestones,
    products: o.proposalProducts.map((p) => ({ id: p.id, ms: p.milestones, stage: p.stage, fc: p.firstConsultDate })),
    history: o.stageHistory.map((h) => h.stage),
    tasks: (o.tasks ?? []).map((t) => t.title).sort(),
    blocks,
  };
}

function report(oppId: string, reached: NonNullable<Parameters<typeof useAppStore.getState>["0"]["oppActivityReports"][number]["reachedMilestones"]>, extra = {}) {
  const s = useAppStore.getState();
  const r = s.addOppActivityReport({
    opportunityId: oppId,
    userId: "u1",
    reportDate: TODAY,
    activityType: "visit",
    summary: "商談",
    reachedMilestones: reached,
    ...extra,
  });
  return { id: r.id, result: useAppStore.getState().syncOppReportToNippou(r.id) };
}

beforeEach(() => {
  useAppStore.setState({ opportunities: [], reports: [], oppActivityReports: [], currentUserId: "u1", currentRole: "general" });
});

describe("H1/H2 日報経路と「ステージを変更」経路の等価性", () => {
  it("同一入力（提案）を両経路で適用すると stage・日付・商品日付・履歴・タスク・活動ブロックが一致する", () => {
    const a = makeOpp();
    const b = makeOpp();
    report(a.id, { proposal: true });
    useAppStore.getState().changeOpportunityStage(b.id, "proposed");
    const sa = snap(a.id);
    const sb = snap(b.id);
    expect(sa.stage).toBe("proposed");
    expect(sa.milestones?.proposalDate).toBe(TODAY);
    expect(sa.products.find((p) => p.id === "a")?.ms?.proposalDate).toBe(TODAY);
    expect(sa.products.find((p) => p.id === "d")?.ms?.proposalDate).toBeUndefined(); // 失注商品は対象外
    expect(sa.blocks).toEqual(["ステージ変更: 初回相談 → 提案"]);
    expect(sa).toEqual(sb);
  });

  it("修正（revision）を日報でチェックすると revisionDate が入り「修正」段へ進む", () => {
    const a = makeOpp();
    report(a.id, { proposal: true });
    report(a.id, { revision: true });
    expect(get(a.id).milestones?.revisionDate).toBe(TODAY);
    expect(get(a.id).stage).toBe("revising");
  });
});

describe("H1 冪等", () => {
  it("同一報告を再保存しても履歴・タスク・活動ブロックが二重化しない", () => {
    const a = makeOpp();
    const { id } = report(a.id, { proposal: true }, { deficiencyNote: "署名漏れ" });
    const first = snap(a.id);
    const defs = get(a.id).deficiencies?.length;
    useAppStore.getState().syncOppReportToNippou(id);
    useAppStore.getState().syncOppReportToNippou(id);
    expect(snap(a.id)).toEqual(first);
    expect(get(a.id).deficiencies?.length).toBe(defs);
    expect(get(a.id).deficiencies?.[0].detail).toBe("署名漏れ");
  });
});

describe("H1 前進のみ", () => {
  it("日報で過去の局面をチェックしてもステージは戻らず、空欄の日付だけ埋める", () => {
    const a = makeOpp();
    report(a.id, { proposal: true });
    const before = get(a.id).stageHistory.length;
    const { result } = report(a.id, { lifePlan: true });
    expect(result?.stageChange).toBeNull();
    expect(get(a.id).stage).toBe("proposed");
    expect(get(a.id).stageHistory.length).toBe(before);
    expect(get(a.id).milestones?.lifePlanDate).toBe(TODAY);
  });

  it("純関数: 成立後に初回相談を報告しても段不変・既存日付を上書きしない", () => {
    const o = { ...makeOpp(), stage: "issued" as const, status: "won" as const, milestones: { firstConsultDate: "2026-01-01" } };
    const r = computeOpportunityProgress(
      o,
      { source: "activity_report", date: "2026-12-01", userId: "u1", reachedMilestones: { firstConsult: true } },
      [],
    );
    expect(r.stageChange).toBeNull();
    expect(r.opp.stage).toBe("issued");
    expect(r.opp.milestones?.firstConsultDate).toBe("2026-01-01");
  });

  it("「ステージを変更」は戻しができ、日報は戻せない", () => {
    const a = makeOpp();
    report(a.id, { proposal: true });
    useAppStore.getState().changeOpportunityStage(a.id, "first_consult");
    expect(get(a.id).stage).toBe("first_consult");
  });
});
