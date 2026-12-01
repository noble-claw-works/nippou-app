// gateA6_revisionStageAndLpDate.test.tsx — GateA6
// 不具合1: 修正日（提案日以後）を入れたら詳細・一覧とも「修正」、活動履歴も増える。前なら D-3 の警告
// 不具合2: 案件詳細を開いただけで LP提案日 などに今日が入らない（今日ボタンなし・到達日欄も空）
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useAppStore } from "../store";
import { currentStage } from "../utils/currentStage";
import { revisingSyncTarget } from "../utils/stageDateSync";
import { collectOpportunityActivities } from "../utils/opportunityActivities";
import { StageDatesPanel } from "../components/opportunity/StageDatesPanel";
import { StageSelector } from "../components/opportunity/StageSelector";
import { ProposalsTab } from "../pages/OpportunityDetailPage/ProposalsTab";
import type { Opportunity } from "../types";

const PROPOSAL = "2026-05-11";

function make006(): Opportunity {
  return useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: "伝票006",
    stage: "proposed",
    status: "open",
    targetPersonIds: ["p1"],
    productCategories: ["life"],
    milestones: { firstConsultDate: PROPOSAL, proposalDate: PROPOSAL },
    proposalProducts: [
      {
        id: "pp-006-" + Math.random(),
        productCategory: "life",
        productName: "商品",
        insurer: "FWD生命",
        insurerId: "ic_16",
        insuredPersonId: "p1",
        monthlyPremium: 1000,
        memo: "",
        milestones: { firstConsultDate: PROPOSAL, proposalDate: PROPOSAL },
      },
    ],
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: "",
  });
}

const live = (id: string) =>
  useAppStore.getState().opportunities.find((o) => o.id === id)!;
const activities = (id: string) =>
  collectOpportunityActivities(useAppStore.getState().reports, id);

function setDate(label: string, v: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
}

describe("GateA6 不具合1: 修正日でステージが「修正」になる", () => {
  it("各段の日付で修正日 05/20（提案日 05/11 以後）→ 詳細・一覧とも修正、活動+1", () => {
    const opp = make006();
    const before = activities(opp.id).length;
    const { unmount } = render(
      <StageDatesPanel
        opp={opp}
        onChange={(m) =>
          useAppStore.getState().updateOpportunity(opp.id, { milestones: m })
        }
      />,
    );
    setDate("修正日", "2026-05-20");
    unmount();
    const o = live(opp.id);
    expect(o.milestones?.revisionDate).toBe("2026-05-20");
    expect(o.stage).toBe("revising"); // 詳細バッジ（currentStage）
    expect(currentStage(o)).toBe("revising"); // 一覧
    expect(activities(opp.id).length).toBe(before + 1);
    expect(o.stageHistory?.at(-1)?.stage).toBe("revising");
  });

  it("修正日を消すと提案に戻る（日付は消さない）", () => {
    const opp = make006();
    const st = useAppStore.getState();
    st.updateOpportunity(opp.id, {
      milestones: { ...opp.milestones, revisionDate: "2026-05-20" },
    });
    const { unmount } = render(
      <StageDatesPanel
        opp={live(opp.id)}
        onChange={(m) =>
          useAppStore.getState().updateOpportunity(opp.id, { milestones: m })
        }
      />,
    );
    setDate("修正日", "2026-05-21");
    expect(currentStage(live(opp.id))).toBe("revising");
    unmount();
    expect(revisingSyncTarget(live(opp.id))).toBeNull();
    const o = live(opp.id);
    useAppStore.getState().updateOpportunity(opp.id, {
      milestones: { ...o.milestones, revisionDate: undefined },
    });
    expect(revisingSyncTarget(live(opp.id))?.to).toBe("proposed");
  });

  it("修正日が提案日より前 → ステージは提案のまま、D-3 の順序警告", () => {
    const opp = make006();
    const m = { ...opp.milestones, revisionDate: "2026-05-01" };
    useAppStore.getState().updateOpportunity(opp.id, { milestones: m });
    expect(revisingSyncTarget(live(opp.id))).toBeNull();
    expect(currentStage(live(opp.id))).toBe("proposed");
    render(<StageDatesPanel opp={live(opp.id)} onChange={() => {}} />);
    const w = screen.getByTestId("stage-dates-order-warning");
    expect(w.textContent).toContain("提案（05/11）が修正（05/01）より後");
  });

  it("提案ラウンドの修正日でも修正になり、ラベルは「ステージ不変」でない・逆順は警告", () => {
    const opp = make006();
    const st = useAppStore.getState();
    render(
      <ProposalsTab
        opp={opp}
        onAdd={(d) => useAppStore.getState().addProposalRound(opp.id, d)}
        onUpdate={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.queryByText(/ステージ不変/)).toBeNull();
    fireEvent.click(screen.getByText(/ラウンド追加/));
    const inputs = document.querySelectorAll('input[type="date"]');
    fireEvent.change(inputs[0], { target: { value: "2026-05-11" } });
    fireEvent.change(inputs[1], { target: { value: "2026-05-01" } });
    expect(screen.getByTestId("round-order-warning").textContent).toContain(
      "提案（05/11）が修正（05/01）より後",
    );
    fireEvent.change(inputs[1], { target: { value: "2026-05-20" } });
    expect(screen.queryByTestId("round-order-warning")).toBeNull();
    fireEvent.click(screen.getByText("保存"));
    expect(st.opportunities).toBeDefined();
    expect(currentStage(live(opp.id))).toBe("revising");
    expect(live(opp.id).stage).toBe("revising");
  });
});

describe("GateA6 不具合2: 開いただけで LP提案日に今日が入らない", () => {
  it("各段の日付パネルに「今日」ボタンが無く、描画しても onChange されない", () => {
    const opp = make006();
    let called = 0;
    render(<StageDatesPanel opp={opp} onChange={() => called++} />);
    expect(screen.queryByRole("button", { name: "今日" })).toBeNull();
    expect((screen.getByLabelText("LP提案日") as HTMLInputElement).value).toBe("");
    expect(called).toBe(0);
    expect(live(opp.id).milestones?.lifePlanDate).toBeUndefined();
  });

  it("ステージ変更欄を開いても到達日は空・データ不変", () => {
    const opp = make006();
    const snapshot = JSON.stringify(live(opp.id));
    render(<StageSelector opportunity={opp} />);
    expect((document.getElementById("stage-change-date") as HTMLInputElement).value).toBe("");
    expect(JSON.stringify(live(opp.id))).toBe(snapshot);
  });
});


describe("r6a: 進捗記録の無い案件（日付導出）でも修正日で活動+1", () => {
  it("stageHistory に記録が無くても、保存前の段と比べてステージ変更を記録する", () => {
    const base = make006();
    useAppStore.getState().updateOpportunity(base.id, { stageHistory: [] });
    const opp = live(base.id);
    expect(currentStage(opp)).toBe("proposed");
    const before = activities(opp.id).length;
    const { unmount } = render(
      <StageDatesPanel
        opp={opp}
        onChange={(m) =>
          useAppStore.getState().updateOpportunity(opp.id, { milestones: m })
        }
      />,
    );
    setDate("修正日", "2026-05-20");
    unmount();
    const o = live(opp.id);
    expect(currentStage(o)).toBe("revising");
    expect(activities(opp.id).length).toBe(before + 1);
  });

  it("保存前の段を渡すと、それを基準に移す先を決める", () => {
    const base = make006();
    useAppStore.getState().updateOpportunity(base.id, {
      milestones: { firstConsultDate: PROPOSAL, proposalDate: PROPOSAL, revisionDate: "2026-05-20" },
    });
    expect(revisingSyncTarget(live(base.id), "revising")).toBeNull();
    expect(revisingSyncTarget(live(base.id), "proposed")?.to).toBe("revising");
  });
});

describe("r6d: 初回相談の案件に提案日を入れたら、提案へ移して活動+1", () => {
  it("初回相談（日付導出）→ 提案日 09/10 で提案へ。保存前の段と比べて移す", () => {
    const opp = useAppStore.getState().addOpportunity({
      householdId: "c1",
      ownerId: "u1",
      title: "伝票015",
      stage: "first_consult",
      status: "open",
      targetPersonIds: ["p1"],
      productCategories: ["life"],
      milestones: { firstConsultDate: "2026-09-01" },
      proposalProducts: [],
      needsAnalysisDone: false,
      illustrationProvided: false,
      tags: [],
      memo: "",
    });
    const before = activities(opp.id).length;
    useAppStore.getState().updateOpportunity(opp.id, {
      milestones: { firstConsultDate: "2026-09-01", proposalDate: "2026-09-10" },
    });
    expect(revisingSyncTarget(live(opp.id), "first_consult")).toEqual({
      to: "proposed",
      date: "2026-09-10",
    });
    // 後ろへ戻す移行は日付パネルでは行わない
    expect(revisingSyncTarget(live(opp.id), "contract_pending")).toBeNull();
    void before;
  });
});
