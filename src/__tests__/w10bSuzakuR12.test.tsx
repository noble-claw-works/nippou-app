import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { opportunityPartySummary, opportunityContractorName } from "../utils/opportunityContractor";
import { backfillProposalContractors } from "../utils/migrations/proposalContractor";
import { effectiveContractorId } from "../components/opportunity/proposalProductMeta";
import { makeInitialDraft, resetDraftKeepingTitle } from "../pages/NewOpportunityPage/newOpportunityDraft";
import { policyInsuredDisplayName, contractorDisplayName } from "../utils/proposalPartyName";
import { OpportunityCard } from "../pages/opportunities/OpportunityCard";

const persons = [
  { id: "p1", name: "伊藤 和子" },
  { id: "p2", name: "伊藤 次郎" },
];
const ext = { name: "山田 花子", relation: "" };
const prod = (o: Record<string, unknown>) => ({ id: "x" + Math.random(), productName: "終身保険", ...o });

describe("W10b 朱雀r12", () => {
  it("世帯外の契約者は案件の契約者(世帯主)より優先され、関係空は（世帯外）", () => {
    const opp = { contractorPersonId: "p1", proposalProducts: [prod({ contractorExternal: ext, insuredPersonId: "p2" })] };
    const s = opportunityPartySummary(opp as never, persons);
    expect(s.contractor).toContain("山田 花子");
    expect(s.contractor).toContain("（世帯外）");
    expect(s.contractor).not.toContain("伊藤 和子");
    expect(s.insured).toBe("伊藤 次郎");
    expect(s.product).toBe("終身保険");
    expect(opportunityContractorName(opp as never, persons)).toContain("山田 花子");
  });

  it("複数商品は全商品名を出し「ほか」を使わない（契約者も全員）", () => {
    const opp = {
      proposalProducts: [
        prod({ productName: "A", contractorPersonId: "p1", insuredPersonId: "p1" }),
        prod({ productName: "B", contractorPersonId: "p2", insuredPersonId: "p2" }),
      ],
    };
    const s = opportunityPartySummary(opp as never, persons);
    expect(s.product).toBe("A、B");
    expect(s.productNames).toEqual(["A", "B"]);
    expect(s.product).not.toContain("ほか");
    expect(s.contractor).toBe("伊藤 和子、伊藤 次郎");
    expect(s.contractor).not.toContain("ほか");
    expect(s.contractorNames).toEqual(["伊藤 和子", "伊藤 次郎"]);
  });

  it("migration は世帯外契約者の商品に世帯主を補完しない", () => {
    const opp = { id: "o", householdId: "h", contractorPersonId: "p1", proposalProducts: [prod({ contractorExternal: ext })] };
    const out = backfillProposalContractors([opp as never], [{ id: "h", headPersonId: "p1" }], [{ id: "p1", householdId: "h" }]);
    expect(out[0].proposalProducts?.[0].contractorPersonId).toBeUndefined();
  });

  it("effectiveContractorId は世帯外なら案件の契約者を継承しない", () => {
    expect(effectiveContractorId({ contractorExternal: ext }, { contractorPersonId: "p1" })).toBeUndefined();
    expect(effectiveContractorId({}, { contractorPersonId: "p1" })).toBe("p1");
  });

  it("世帯切替の初期化でも手入力済みの案件名は残る", () => {
    const prev = { ...makeInitialDraft("u1"), title: "手入力の案件名", titleTouched: true, memo: "x" };
    const next = resetDraftKeepingTitle(prev, "u1");
    expect(next.title).toBe("手入力の案件名");
    expect(next.titleTouched).toBe(true);
    expect(next.memo).toBe("");
    const auto = resetDraftKeepingTitle({ ...prev, titleTouched: false }, "u1");
    expect(auto.title).toBe("");
  });

  it("一覧カードに契約者・被保険者・商品名が出る", () => {
    const opp = {
      id: "o1", householdId: "h", ownerId: "u", title: "t", stage: "first_consult", status: "open",
      contractorPersonId: "p1", tasks: [], productCategories: [], createdAt: "2026-01-01", updatedAt: "2026-01-01",
      proposalProducts: [prod({ contractorExternal: ext, insuredPersonId: "p2" })],
    };
    render(
      <OpportunityCard
        opp={opp as never}
        persons={persons}
        users={[]}
        getContractorName={() => "伊藤 和子"}
        onNavigate={() => {}}
      />,
    );
    expect(screen.getByTestId("opp-card-insured").textContent).toContain("伊藤 次郎");
    expect(screen.getByTestId("opp-card-product").textContent).toContain("終身保険");
    expect(document.body.textContent).toContain("山田 花子");
  });

  it("一覧カードは商品を全件表示し「ほか」を出さない", () => {
    const names = ["定期保険", "医療保険", "終身保険", "がん保険", "年金保険"];
    const opp = {
      id: "o2", householdId: "h", ownerId: "u", title: "t", stage: "first_consult", status: "open",
      contractorPersonId: "p1", tasks: [], productCategories: [], createdAt: "2026-01-01", updatedAt: "2026-01-01",
      proposalProducts: names.map((n) => prod({ productName: n, contractorPersonId: "p1", insuredPersonId: "p1" })),
    };
    render(<OpportunityCard opp={opp as never} persons={persons} users={[]} getContractorName={() => "伊藤 和子"} onNavigate={() => {}} />);
    const el = screen.getByTestId("opp-card-product");
    for (const n of names) expect(el.textContent).toContain(n);
    expect(el.textContent).not.toContain("ほか");
    expect(el.querySelectorAll("li").length).toBe(5);
  });

  it("契約(Policy)の被保険者は複数・世帯外も共通関数で表示（行・詳細共通）", () => {
    const pol = { contractorPersonId: "p1", insuredPersonIds: ["p2"], insuredExternal: ext };
    expect(policyInsuredDisplayName(pol, persons)).toBe("伊藤 次郎、山田 花子（世帯外）");
    expect(policyInsuredDisplayName({}, persons)).toBe("");
    expect(contractorDisplayName(pol as never, persons)).toBe("伊藤 和子");
    expect(contractorDisplayName({ contractorExternal: ext } as never, persons)).toBe("山田 花子（世帯外）");
  });
});
