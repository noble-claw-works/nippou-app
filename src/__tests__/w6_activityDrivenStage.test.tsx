// W6（tester-feedback-3）: 活動起点の段階更新（案A）
// 活動が正本・日付はその結果。日付欄は表示のみ。日報の実績ブロック経由でも同じ結果・二重記録なし
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useAppStore } from "../store";
import { currentStage } from "../utils/currentStage";
import { STAGE_MILESTONE_KEY } from "../utils/opportunityStage";
import { recomputeMilestonesFromReports } from "../utils/reportMilestoneDates";
import { StageDatesPanel } from "../components/opportunity/StageDatesPanel";
import { ActivityTimeline } from "../pages/OpportunityDetailPage/ActivityTimeline";
import { BlockModal, type BlockModalState } from "../components/today/BlockModal";
import { canQuickIssue, showQuickIssue } from "../pages/OpportunityDetailPage/canQuickIssue";
import { defaultReportDate } from "../pages/opportunityReport/helpers";
import type { Opportunity, OpportunityActivityReport } from "../types";

const PROPOSAL = STAGE_MILESTONE_KEY.proposed as keyof NonNullable<Opportunity["milestones"]>;
const live = (id: string) => useAppStore.getState().opportunities.find((o) => o.id === id)!;
const oppReports = (id: string) =>
  useAppStore.getState().oppActivityReports.filter((r) => r.opportunityId === id);
const nippou = (date: string) =>
  useAppStore.getState().reports.find((r) => r.userId === "u1" && r.date === date);
const blocksOf = (date: string, reportId: string) =>
  (nippou(date)?.blocks ?? []).filter((b) => b.sourceReportId === reportId);
const stageChangeBlocks = (date: string, oppId: string) =>
  (nippou(date)?.blocks ?? []).filter(
    (b) => b.opportunityId === oppId && !b.sourceReportId && /→/.test(b.title ?? ""),
  );

let seq = 0;
function makeOpp(extra: Partial<Opportunity> = {}): Opportunity {
  seq += 1;
  const o = useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: `W6 案件 ${seq}`,
    stage: "first_consult",
    status: "open",
    targetPersonIds: ["p1"],
    productCategories: ["life"],
    milestones: { firstConsultDate: "2026-10-01" },
    proposalProducts: [],
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: "",
    ...extra,
  });
  return live(o.id);
}

function recordReport(oppId: string, date: string, reached: OpportunityActivityReport["reachedMilestones"]) {
  const s = useAppStore.getState();
  const created = s.addOppActivityReport({
    opportunityId: oppId,
    userId: "u1",
    reportDate: date,
    activityType: "visit",
    summary: "提案書を説明",
    reachedMilestones: reached,
  });
  s.syncOppReportToNippou(created.id);
  return created.id;
}

describe("W6 A: 活動を記録 → 日付・段・活動・日報が 1 件ずつ", () => {
  it("提案チェックで報告すると、提案日=報告日・段=提案・報告1・日報ブロック1", () => {
    const opp = makeOpp();
    const rid = recordReport(opp.id, "2026-11-10", { proposal: true });
    const o = live(opp.id);
    expect(o.milestones?.[PROPOSAL]).toBe("2026-11-10");
    expect(currentStage(o)).toBe("proposed");
    expect(oppReports(opp.id)).toHaveLength(1);
    expect(blocksOf("2026-11-10", rid)).toHaveLength(1);
  });
});

describe("W6 Q2: 日報の実績ブロック経由でも同じ結果・二重記録なし", () => {
  it("recordActivityFromBlock: 提案日・段・報告1、再保存しても報告/段変更は増えない", () => {
    const opp = makeOpp();
    const s = useAppStore.getState();
    const first = s.recordActivityFromBlock({
      opportunityId: opp.id,
      userId: "u1",
      reportDate: "2026-11-11",
      blockType: "visit",
      title: "鈴木様 提案",
      reachedMilestones: { proposal: true },
    });
    const o = live(opp.id);
    expect(o.milestones?.[PROPOSAL]).toBe("2026-11-11");
    expect(currentStage(o)).toBe("proposed");
    expect(oppReports(opp.id)).toHaveLength(1);
    // 日報ブロックは呼び出し側（タイムライン）が持つ。報告側からは作らない
    expect(blocksOf("2026-11-11", first.reportId)).toHaveLength(0);
    const stageBlocks = stageChangeBlocks("2026-11-11", opp.id).length;

    // 同じブロックを再保存（sourceReportId 付き）
    const second = useAppStore.getState().recordActivityFromBlock({
      opportunityId: opp.id,
      userId: "u1",
      reportDate: "2026-11-11",
      blockType: "visit",
      title: "鈴木様 提案（追記）",
      reachedMilestones: { proposal: true },
      sourceReportId: first.reportId,
    });
    expect(second.reportId).toBe(first.reportId);
    expect(oppReports(opp.id)).toHaveLength(1);
    expect(stageChangeBlocks("2026-11-11", opp.id)).toHaveLength(stageBlocks);
  });

  it("節目チェックなしの実績ブロックは活動報告を作らない（呼び出し判定）", async () => {
    const { hasReachedMilestone } = await import("../utils/reportMilestoneDates");
    expect(hasReachedMilestone(undefined)).toBe(false);
    expect(hasReachedMilestone({ proposal: false })).toBe(false);
    expect(hasReachedMilestone({ application: true })).toBe(true);
  });
});

describe("W6 Q1: 報告を直すと日付が数え直される", () => {
  it("チェックを外すとその報告由来の日付が消える", () => {
    const opp = makeOpp();
    const rid = recordReport(opp.id, "2026-11-12", { proposal: true });
    expect(live(opp.id).milestones?.[PROPOSAL]).toBe("2026-11-12");
    const s = useAppStore.getState();
    const before = s.oppActivityReports.find((r) => r.id === rid)!;
    s.updateOppActivityReport(rid, { reachedMilestones: {} });
    s.syncOppReportToNippou(rid, {
      previous: { reportDate: before.reportDate, reachedMilestones: before.reachedMilestones },
    });
    expect(live(opp.id).milestones?.[PROPOSAL]).toBeUndefined();
  });

  it("報告日を直すと日付が移り、旧日付の日報ブロックは外れる（二重にならない）", () => {
    const opp = makeOpp();
    const rid = recordReport(opp.id, "2026-11-13", { proposal: true });
    const s = useAppStore.getState();
    s.updateOppActivityReport(rid, { reportDate: "2026-11-09" });
    s.syncOppReportToNippou(rid, {
      previous: { reportDate: "2026-11-13", reachedMilestones: { proposal: true } },
    });
    expect(live(opp.id).milestones?.[PROPOSAL]).toBe("2026-11-09");
    expect(blocksOf("2026-11-13", rid)).toHaveLength(0);
    expect(blocksOf("2026-11-09", rid)).toHaveLength(1);
  });

  it("同じ節目の報告が複数あれば最も早い報告日。片方を外すと残りの日付へ", () => {
    const reports = [
      { id: "a", reportDate: "2026-11-05", reachedMilestones: { proposal: true } },
      { id: "b", reportDate: "2026-11-08", reachedMilestones: { proposal: true } },
    ] as OpportunityActivityReport[];
    expect(recomputeMilestonesFromReports({}, reports)[PROPOSAL]).toBe("2026-11-05");
    const after = [{ ...reports[0], reachedMilestones: {} }, reports[1]];
    expect(
      recomputeMilestonesFromReports({ [PROPOSAL]: "2026-11-05" }, after, {
        reportDate: "2026-11-05",
        reachedMilestones: { proposal: true },
      })[PROPOSAL],
    ).toBe("2026-11-08");
  });

  it("報告以外（ステージ変更）で入った日付は報告の再計算で消えない", () => {
    expect(recomputeMilestonesFromReports({ [PROPOSAL]: "2026-10-20" }, [])[PROPOSAL]).toBe(
      "2026-10-20",
    );
  });
});

describe("W6 Q1: 案件詳細の日付欄は表示のみ", () => {
  it("StageDatesPanel に入力欄が無く、日付は表示される", () => {
    const opp = makeOpp();
    recordReport(opp.id, "2026-11-14", { proposal: true });
    const { container } = render(<StageDatesPanel opp={live(opp.id)} />);
    expect(container.querySelectorAll("input, select, textarea")).toHaveLength(0);
    expect(screen.getByTestId(`stage-date-${PROPOSAL}`).textContent).toContain("2026/11/14");
  });

  it("活動履歴の報告由来の行から報告を開いて直せる", () => {
    render(
      <MemoryRouter>
        <ActivityTimeline
          opportunityId="o1"
          blocks={[{ id: "b1", type: "visit", date: "2026-11-14", title: "提案", sourceReportId: "r1" }]}
        />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("activity-edit-link").getAttribute("href")).toBe(
      "/opportunities/o1/reports/r1",
    );
  });
});

describe("W6 ⑥: 契約発行ボタンは契約予定/契約のときだけ", () => {
  const product = { id: "pp1" } as Opportunity["proposalProducts"][number];
  const with_ = (stage: Opportunity["stage"], products = [product]) =>
    ({ stage, stageHistory: [], milestones: stage === "issued" ? { establishedDate: "2026-12-01" } : {}, proposalProducts: products }) // WP-A: issued は成立日ありのときだけ as unknown as Opportunity;
  it("提案・申込準備では出ない", () => {
    expect(canQuickIssue(with_("first_consult"))).toBe(false);
    expect(canQuickIssue(with_("proposed"))).toBe(false);
  });
  it("契約予定・契約では出る（商品ありのとき）", () => {
    expect(canQuickIssue(with_("contract_pending"))).toBe(true);
    expect(canQuickIssue(with_("contract"))).toBe(true);
    expect(canQuickIssue(with_("contract", []))).toBe(false);
  });
  it("契約予定・契約では商品0件でもボタンは出る（押せない）（r11b B5）", () => {
    expect(showQuickIssue(with_("contract_pending", []))).toBe(true);
    expect(showQuickIssue(with_("contract", []))).toBe(true);
    expect(canQuickIssue(with_("contract_pending", []))).toBe(false);
    expect(showQuickIssue(with_("proposed", []))).toBe(false);
    expect(showQuickIssue(with_("first_consult"))).toBe(false);
    expect(showQuickIssue(with_("issued"))).toBe(false);
  });
  it("発行済・失注では出ない", () => {
    expect(canQuickIssue(with_("issued"))).toBe(false);
    expect(canQuickIssue(with_("lost"))).toBe(false);
  });
});

describe("W6 ③: 報告日の既定", () => {
  it("次回アポ日が今日以前ならその日", () => {
    expect(defaultReportDate({ nextActionDate: "2026-11-28" }, "2026-12-02")).toBe("2026-11-28");
    expect(defaultReportDate({ nextActionDate: "2026-12-02" }, "2026-12-02")).toBe("2026-12-02");
  });
  it("次回アポ日が未来・未設定なら今日", () => {
    expect(defaultReportDate({ nextActionDate: "2026-12-10" }, "2026-12-02")).toBe("2026-12-02");
    expect(defaultReportDate({}, "2026-12-02")).toBe("2026-12-02");
    expect(defaultReportDate(undefined, "2026-12-02")).toBe("2026-12-02");
  });
});

describe("W6 Q2: 日報の実績ブロックに節目チェックが出る", () => {
  const baseState = (oppId: string, col: "planned" | "actual"): BlockModalState => ({
    open: true,
    isNew: true,
    col,
    focusCustomer: false,
    block: { type: "visit", startTime: "10:00", endTime: "11:00", customerId: "c1", opportunityId: oppId },
  });
  const renderModal = (state: BlockModalState) =>
    render(
      <MemoryRouter>
        <BlockModal
          state={state}
          customers={useAppStore.getState().customers}
          continueInput={false}
          setContinueInput={() => {}}
          onSave={() => {}}
          onDelete={() => {}}
          onClose={() => {}}
          onChange={() => {}}
        />
      </MemoryRouter>,
    );
  it("実績＋案件ありなら「この活動で到達した節目」が出る", () => {
    const opp = makeOpp();
    renderModal(baseState(opp.id, "actual"));
    expect(screen.getByTestId("block-milestone-checks").textContent).toContain("この活動で到達した節目");
  });
  it("予定には出ない", () => {
    const opp = makeOpp();
    renderModal(baseState(opp.id, "planned"));
    expect(screen.queryByTestId("block-milestone-checks")).toBeNull();
  });
});
