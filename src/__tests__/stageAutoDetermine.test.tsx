// stageAutoDetermine.test.tsx — ステージは日付から自動判定。案件詳細に手動変更UIは出さない
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useAppStore } from "../store";
import { currentStage, isStageMismatch } from "../utils/currentStage";
import { OPPORTUNITIES } from "../data/seed/opportunities";
import { LostStageAction } from "../components/opportunity/LostStageAction";
import type { Opportunity } from "../types";

function make(stage: Opportunity["stage"], milestones: Opportunity["milestones"]): Opportunity {
  return {
    id: "x", householdId: "c1", ownerId: "u1", title: "t", stage, status: "open",
    targetPersonIds: ["p1"], productCategories: ["life"], milestones, proposalProducts: [], proposals: [], stageHistory: [],
    createdAt: "2026-01-01", updatedAt: "2026-01-01",
  } as unknown as Opportunity;
}

describe("ステージ自動判定", () => {
  it("LP提案日まで → LP提案（保存stageが違っても日付が正）", () => {
    const o = make("contract_pending", { firstConsultDate: "2026-05-01", lifePlanDate: "2026-05-05" });
    expect(currentStage(o)).toBe("lifeplan");
    expect(isStageMismatch(o)).toBe(true);
  });
  it("契約日まで入れば 契約", () => {
    const o = make("proposed", {
      firstConsultDate: "2026-05-01", lifePlanDate: "2026-05-05", proposalDate: "2026-05-10",
      contractDate: "2026-05-20",
    });
    expect(currentStage(o)).toBe("contract");
  });
  it("失注は日付で決まらないので stage=lost を優先", () => {
    expect(currentStage(make("lost", { firstConsultDate: "2026-05-01" }))).toBe("lost");
  });
  it("seed の食い違い件数を数える（情報用）", () => {
    const n = OPPORTUNITIES.filter(isStageMismatch).length;
    console.log("STAGE_MISMATCH_COUNT", n, "of", OPPORTUNITIES.length);
    expect(n).toBeGreaterThanOrEqual(0);
  });
});

describe("案件詳細の手動ステージ変更を外す", () => {
  it("LostStageAction は失注のみ。「ステージを変更」を出さない", () => {
    const o = useAppStore.getState().opportunities[0];
    render(<MemoryRouter><LostStageAction opp={o} /></MemoryRouter>);
    expect(screen.queryByText(/ステージを変更/)).toBeNull();
    expect(screen.getByText("失注にする")).toBeTruthy();
  });
});
