// 朱雀 r12m S2: 契約発行の確認画面で Tab・Shift+Tab が画面内で循環する
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useAppStore } from "../store";
import { QuickPolicyIssueModal } from "../components/policy/QuickPolicyIssueModal";

function makeOpp() {
  const o = useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: "r12m 案件",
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
  });
  return useAppStore.getState().opportunities.find((x) => x.id === o.id)!;
}

function focusables(dlg: HTMLElement) {
  return Array.from(
    dlg.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

describe("r12m 確認画面のフォーカス循環", () => {
  it("最後の要素で Tab → 最初へ、最初の要素で Shift+Tab → 最後へ", () => {
    render(
      <div>
        <button>背景ボタン</button>
        <QuickPolicyIssueModal opportunity={makeOpp()} onClose={() => {}} />
      </div>,
    );
    const dlg = screen.getByRole("dialog", { name: /契約発行/ });
    const items = focusables(dlg);
    expect(items.length).toBeGreaterThan(1);
    const first = items[0];
    const last = items[items.length - 1];
    last.focus();
    fireEvent.keyDown(document.activeElement!, { key: "Tab" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("背景にフォーカスがあるときの Tab は確認画面の中へ戻す", () => {
    render(
      <div>
        <button>背景ボタン</button>
        <QuickPolicyIssueModal opportunity={makeOpp()} onClose={() => {}} />
      </div>,
    );
    const dlg = screen.getByRole("dialog", { name: /契約発行/ });
    screen.getByText("背景ボタン").focus();
    fireEvent.keyDown(document.activeElement!, { key: "Tab" });
    expect(dlg.contains(document.activeElement)).toBe(true);
  });
});
