// 305 ⑤-2/⑤-3: 世帯まとめ入力の成立日欄の権限表示・成約契約タブの成立/提案中件数
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Opportunity, Role } from "../types";
import { useAppStore } from "../store";
import { OpportunityCardDetails } from "../pages/HouseholdBatchEntryPage/OpportunityCardDetails";
import { issuedPoliciesTabLabel } from "../pages/OpportunityDetailPage/constants";
import type { DraftOpportunity } from "../utils/householdBatchEntry";

const saved = (est?: string) =>
  ({
    id: "opp-x",
    proposalProducts: [],
    tasks: [],
    deficiencies: [],
    ...(est ? { milestones: { establishedDate: est } } : {}),
  }) as unknown as Opportunity;

function renderDetails(opp: Opportunity, role: Role, draftEst?: string) {
  useAppStore.setState({ opportunities: [opp], currentRole: role } as never);
  const draft = {
    ...opp,
    milestones: draftEst ? { establishedDate: draftEst } : {},
    _isNew: false,
    _isDirty: false,
    _isOpen: true,
  } as unknown as DraftOpportunity;
  render(
    <OpportunityCardDetails
      draft={draft}
      detailsOpen
      setDetailsOpen={() => {}}
      milestones={draft.milestones ?? {}}
      milestoneWarnings={[]}
      deficiencies={[]}
      todayStr="2026-12-22"
      onMilestoneChange={() => {}}
      onAddDeficiency={() => {}}
      onRemoveDeficiency={() => {}}
      onUpdateDeficiencyField={() => {}}
      onUpdate={() => {}}
    />,
  );
  return screen.getAllByLabelText(/成立日|始期日/)[0] as HTMLInputElement;
}

describe("⑤-3 世帯まとめ入力 成立日欄の権限", () => {
  beforeEach(() => document.body.replaceChildren());
  it("成立日が保存済み: 管理者は入力可", () => {
    expect(renderDetails(saved("2026-12-01"), "admin", "2026-12-01").disabled).toBe(false);
  });
  it.each(["manager", "general", "executive"] as Role[])("成立日が保存済み: %s は disabled + title", (role) => {
    const el = renderDetails(saved("2026-12-01"), role, "2026-12-01");
    expect(el.disabled).toBe(true);
    expect(el.title).toBe("成立日の取り消しは管理者のみ可能です");
  });
  it("保存前の値で判定: draft で消しても非管理者は disabled のまま", () => {
    expect(renderDetails(saved("2026-12-01"), "general", undefined).disabled).toBe(true);
  });
  it.each(["admin", "manager", "general", "executive"] as Role[])("成立日なしの案件: %s は入力可", (role) => {
    expect(renderDetails(saved(), role).disabled).toBe(false);
  });
});

describe("⑤-2 成約契約タブ見出し", () => {
  it("成立のみ", () => expect(issuedPoliciesTabLabel(0, 0, 1)).toBe("📜 成約契約 (0) ／ 成立 1件"));
  it("両方", () => expect(issuedPoliciesTabLabel(0, 2, 1)).toBe("📜 成約契約 (0) ／ 成立 1件・提案中 2件"));
  it("提案中のみ", () => expect(issuedPoliciesTabLabel(0, 2)).toBe("📜 成約契約 (0) ／ 提案中 2件"));
  it("どちらも0", () => expect(issuedPoliciesTabLabel(2, 0, 0)).toBe("📜 成約契約 (2)"));
});
