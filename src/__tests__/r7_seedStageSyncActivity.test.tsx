// r7: 進捗記録の無い案件（初期データの鈴木家など）で日付を入れて段が進んだとき、活動・履歴が記録される
// 原因: 保存後の currentStage が日付導出で既に移った先になり、computeOpportunityProgress が「変化なし」と判定していた
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useAppStore } from "../store";
import { currentStage, hasProgressRecord } from "../utils/currentStage";
import { collectOpportunityActivities } from "../utils/opportunityActivities";
import { StageDatesPanel } from "../components/opportunity/StageDatesPanel";
import type { Opportunity } from "../types";

function makeSeedLike(milestones: Opportunity["milestones"], stage: Opportunity["stage"]): Opportunity {
  const o = useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: "r7 初期データ相当",
    stage,
    status: "open",
    targetPersonIds: ["p1"],
    productCategories: ["life"],
    milestones,
    proposalProducts: [],
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: "",
  });
  // 初期データ相当: 進捗記録（source 付き履歴）を持たない
  useAppStore.getState().updateOpportunity(o.id, { stageHistory: [] });
  return live(o.id);
}

const live = (id: string) => useAppStore.getState().opportunities.find((o) => o.id === id)!;
const acts = (id: string) => collectOpportunityActivities(useAppStore.getState().reports, id);

function Panel({ id }: { id: string }) {
  const opp = useAppStore((s) => s.opportunities.find((o) => o.id === id)!);
  const update = useAppStore((s) => s.updateOpportunity);
  return <StageDatesPanel opp={opp} onChange={(m) => update(id, { milestones: m })} />;
}

describe("r7: 進捗記録の無い案件で日付から段が進むと活動+1", () => {
  it("初回相談に提案日を入れる → 提案、活動+1・履歴に 初回相談→提案", () => {
    const opp = makeSeedLike({ firstConsultDate: "2026-11-26" }, "first_consult");
    expect(hasProgressRecord(opp)).toBe(false);
    const before = acts(opp.id).length;
    render(<Panel id={opp.id} />);
    fireEvent.change(screen.getByLabelText("提案日"), { target: { value: "2026-12-02" } });
    const after = live(opp.id);
    expect(currentStage(after)).toBe("proposed");
    expect(acts(opp.id).length).toBe(before + 1);
    expect(acts(opp.id)[0].title).toBe("ステージ変更: 初回相談 → 提案");
    expect(hasProgressRecord(after)).toBe(true);
  });

  it("修正日を消すと 修正→提案、入れ直すと 提案→修正（活動+2）", () => {
    const opp = makeSeedLike(
      { firstConsultDate: "2026-05-11", proposalDate: "2026-05-11", revisionDate: "2026-05-20" },
      "revising",
    );
    expect(currentStage(opp)).toBe("revising");
    const before = acts(opp.id).length;
    render(<Panel id={opp.id} />);
    fireEvent.click(screen.getByRole("button", { name: "修正日を消す" }));
    expect(currentStage(live(opp.id))).toBe("proposed");
    fireEvent.change(screen.getByLabelText("修正日"), { target: { value: "2026-05-20" } });
    expect(currentStage(live(opp.id))).toBe("revising");
    expect(acts(opp.id).length).toBe(before + 2);
  });
});
