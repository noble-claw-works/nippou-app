// R4 / 朱雀 r12z S3: 契約発行の確認画面を Esc で閉じられる・dialog として公開される
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useAppStore } from "../store";
import { QuickPolicyIssueModal } from "../components/policy/QuickPolicyIssueModal";

function makeOpp() {
  const o = useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: "R4 案件",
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

describe("R4 契約発行の確認画面", () => {
  it("role=dialog・aria-modal・見出しで名前付け、開くと入力位置はキャンセル", () => {
    render(<QuickPolicyIssueModal opportunity={makeOpp()} onClose={() => {}} />);
    const dlg = screen.getByRole("dialog", { name: /契約発行/ });
    expect(dlg.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement?.textContent).toContain("キャンセル");
  });

  it("Esc で onClose が1回呼ばれ、発行はされない", () => {
    const onClose = vi.fn();
    const before = useAppStore.getState().opportunities.length;
    render(<QuickPolicyIssueModal opportunity={makeOpp()} onClose={onClose} />);
    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().opportunities.length).toBe(before + 1);
  });
});
