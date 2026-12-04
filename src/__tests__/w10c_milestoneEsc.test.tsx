// W10c S3: 局面到達の確認ダイアログで Esc が効く
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { useAppStore } from "../store";
import { OpportunityDetailPage } from "../pages/OpportunityDetailPage";
import { OpportunityReportPage } from "../pages/OpportunityReportPage";

function makeOpp() {
  const o = useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: "W10c 案件",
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

function firstMilestoneCheckbox(root: HTMLElement) {
  const label = Array.from(root.querySelectorAll("label")).find((l) =>
    l.textContent?.includes("初回"),
  );
  return label!.querySelector("input[type=checkbox]") as HTMLInputElement;
}

describe("W10c 局面到達の確認ダイアログ Esc", () => {
  it("モーダル版: Esc で確認だけ閉じ、チェックは付かず、モーダルは残り、フォーカスはチェックボックスへ戻る", () => {
    const opp = makeOpp();
    render(
      <MemoryRouter initialEntries={["/opportunities/" + opp.id]}>
        <Routes>
          <Route path="/opportunities/:id" element={<OpportunityDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId("record-activity-button"));
    const dlg = screen.getByTestId("record-activity-modal");
    const cb = firstMilestoneCheckbox(dlg);
    cb.focus();
    fireEvent.click(cb);
    expect(screen.getByText("局面到達の確認")).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    expect(screen.queryByText("局面到達の確認")).toBeNull();
    expect(screen.getByTestId("record-activity-modal")).toBeTruthy();
    expect(firstMilestoneCheckbox(screen.getByTestId("record-activity-modal")).checked).toBe(false);
    expect(document.activeElement).toBe(firstMilestoneCheckbox(screen.getByTestId("record-activity-modal")));
  });

  it("ページ版: Esc で確認が閉じ、チェックは付かない", () => {
    const opp = makeOpp();
    const { container } = render(
      <MemoryRouter initialEntries={["/opportunities/" + opp.id + "/report"]}>
        <Routes>
          <Route path="/opportunities/:id/report" element={<OpportunityReportPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const cb = firstMilestoneCheckbox(container);
    cb.focus();
    fireEvent.click(cb);
    expect(screen.getByText("局面到達の確認")).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    expect(screen.queryByText("局面到達の確認")).toBeNull();
    expect(firstMilestoneCheckbox(container).checked).toBe(false);
    expect(document.activeElement).toBe(firstMilestoneCheckbox(container));
    void within;
  });
});
