// W10c: 作成エラーの全件列挙と Esc 確認ダイアログ
import { describe, it, expect } from "vitest";
import { makeInitialDraft, validateDraft, validateDraftAll, joinDraftIssues } from "../pages/NewOpportunityPage/newOpportunityDraft";
import { milestoneCheckWarning } from "../pages/opportunityReport/helpers";

describe("W10c validateDraftAll", () => {
  it("確度とチャネルが両方未選択なら両方返し、先頭は確度", () => {
    const d = { ...makeInitialDraft("u1"), title: "案件", confidence: "" as never };
    const issues = validateDraftAll(d, "h1");
    expect(issues.map((i) => i.field)).toEqual(["confidence", "channel"]);
    expect(joinDraftIssues(issues)).toBe("確度を選んでください／チャネルを選んでください");
    expect(validateDraft(d, "h1")).toBe("確度を選んでください");
  });
  it("全部そろっていれば空", () => {
    const d = { ...makeInitialDraft("u1"), title: "案件", confidence: "A" as never, channelId: "ch1" };
    expect(validateDraftAll(d, "h1")).toEqual([]);
    expect(validateDraft(d, "h1")).toBeNull();
  });
});

describe("W10c 到達済み文言", () => {
  it("到達日は変わらないことを説明する", () => {
    const m = milestoneCheckWarning("proposal", { stage: "proposed", milestones: { proposalDate: "2026-11-01" } } as never, "提案");
    expect(m).toContain("到達済み");
    expect(m).toContain("2026-11-01 のまま変わりません");
  });
});
