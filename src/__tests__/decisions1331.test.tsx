import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { OpportunityCard } from "../pages/opportunities/OpportunityCard";
import { opportunityPartySummary } from "../utils/opportunityContractor";
import { readFileSync } from "node:fs";

const persons = [
  { id: "p1", name: "伊藤 和子" },
  { id: "p2", name: "伊藤 次郎" },
  { id: "p3", name: "伊藤 三郎" },
];
const prod = (o: Record<string, unknown>) => ({ id: "x" + Math.random(), productName: "終身保険", ...o });

describe("決定1331: 契約者・被保険者は全員表示（ほかN件なし）", () => {
  const opp = {
    id: "o", householdId: "h", ownerId: "u", title: "t", stage: "first_consult", status: "open",
    contractorPersonId: "p1", tasks: [], productCategories: [], createdAt: "2026-01-01", updatedAt: "2026-01-01",
    proposalProducts: [
      prod({ contractorPersonId: "p1", insuredPersonId: "p2" }),
      prod({ contractorPersonId: "p2", insuredPersonId: "p3" }),
      prod({ contractorPersonId: "p1", insuredPersonId: "p2" }),
    ],
  };
  it("要約は重複1つで全員", () => {
    const s = opportunityPartySummary(opp as never, persons);
    expect(s.contractorNames).toEqual(["伊藤 和子", "伊藤 次郎"]);
    expect(s.insuredNames).toEqual(["伊藤 次郎", "伊藤 三郎"]);
  });
  it("カードにチップで全員、ほか表記なし", () => {
    render(<OpportunityCard opp={opp as never} persons={persons} users={[]} getContractorName={() => ""} onNavigate={() => {}} />);
    const c = screen.getByTestId("opp-card-contractor");
    const i = screen.getByTestId("opp-card-insured");
    expect(c.querySelectorAll("li").length).toBe(2);
    expect(i.querySelectorAll("li").length).toBe(2);
    expect(i.textContent).toContain("伊藤 三郎");
    expect(document.body.textContent).not.toContain("ほか");
  });
});

describe("決定1331: 日報ブロック編集にステージ手動選択なし", () => {
  it("BlockModal は StageSelector を使わず自動判定を表示", () => {
    const src = readFileSync("src/components/today/BlockModal.tsx", "utf8");
    expect(src).not.toContain("StageSelector");
    expect(src).toContain("effectiveStage");
    expect(src).not.toMatch(/stages*:/);
  });
});
