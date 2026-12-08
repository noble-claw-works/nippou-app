import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IssuedPoliciesTab } from "../pages/OpportunityDetailPage/IssuedPoliciesTab";
import { useAppStore } from "../store";

// R1: 案件詳細の成約契約タブにも、契約詳細・世帯詳細と同じ契約者・被保険者を出す
describe("R1 成約契約タブの契約者表示", () => {
  beforeEach(() => {
    useAppStore.setState({ persons: [{ id: "p1", name: "伊藤 和子", householdId: "h" }] as never });
  });
  it("世帯外の契約者と世帯員の被保険者が出る", () => {
    const opp = { id: "opp1", title: "伊藤家", householdId: "h", stage: "issued", status: "won", proposalProducts: [], tasks: [] } as never;
    const policy = {
      id: "pol1", status: "pending", productName: "収入保障保険", insurer: "A生命", monthlyPremium: 3000,
      contractorPersonId: "", contractorExternal: { name: "架空 太郎", relation: "知人" }, insuredPersonIds: ["p1"],
    } as never;
    render(
      <MemoryRouter>
        <IssuedPoliciesTab opp={opp} issuedPolicies={[policy]} showQuickIssue={false} onShowQuickIssue={() => {}} onCloseQuickIssue={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByText(/契約者: 架空 太郎（世帯外・知人）/)).toBeTruthy();
    expect(screen.getByText(/被保険者: 伊藤 和子/)).toBeTruthy();
  });
});
