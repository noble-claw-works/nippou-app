import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ProductsTab } from "../pages/OpportunityDetailPage/ProductsTab";
import { isProductLocked } from "../utils/productLock";
import { OpportunityCard } from "../pages/opportunities/OpportunityCard";
import { opportunityPartySummaryWithPolicies } from "../utils/opportunityContractor";

const persons = [{ id: "p1", name: "伊藤 和子" }];
const pp = {
  id: "pp1",
  productName: "終身保険X",
  productCategory: "whole_life",
  insurer: "A生命",
  monthlyPremium: 1000,
  contractorExternal: { name: "架空 太郎", relation: "知人" },
  insuredPersonId: "p1",
};
const mkOpp = (o: Record<string, unknown>) =>
  ({ id: "opp1", title: "伊藤家", householdId: "h", stage: "issued", status: "won", productCategories: [], proposalProducts: [], tasks: [], ...o }) as never;
const policy = {
  id: "id_10003",
  sourceOpportunityId: "opp1",
  contractorPersonId: "",
  contractorExternal: { name: "架空 太郎", relation: "知人" },
  insuredPersonIds: ["p1"],
  productName: "終身保険X",
} as never;

describe("W10e 成立案件の提案商品が空になる件", () => {
  it("成立済み案件では商品の削除ボタンが無効で onDelete が呼ばれない", () => {
    const onDelete = vi.fn();
    const opp = mkOpp({ proposalProducts: [pp] });
    expect(isProductLocked(opp, pp as never)).toBe(true);
    render(
      <MemoryRouter>
        <ProductsTab opp={opp} persons={persons as never} onAdd={() => {}} onEdit={() => {}} onDelete={onDelete} />
      </MemoryRouter>,
    );
    const btn = screen.getByTestId("pp-delete") as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    fireEvent.click(btn);
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("未成立なら削除可能", () => {
    const onDelete = vi.fn();
    const opp = mkOpp({ stage: "proposed", status: "open", proposalProducts: [{ ...pp, contractorExternal: undefined }] });
    render(
      <MemoryRouter>
        <ProductsTab opp={opp} persons={persons as never} onAdd={() => {}} onEdit={() => {}} onDelete={onDelete} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId("pp-delete"));
    expect(onDelete).toHaveBeenCalledWith("pp1");
  });

  it("成立で商品が空なら契約(sourceOpportunityId)から契約者・被保険者・商品を出す", () => {
    const s = opportunityPartySummaryWithPolicies(mkOpp({}), persons, [policy]);
    expect(s.contractor).toBe("架空 太郎（世帯外・知人）");
    expect(s.insured).toBe("伊藤 和子");
    expect(s.product).toBe("終身保険X");
    const viaReflection = { ...(policy as object), sourceOpportunityId: undefined, reflectionSource: { opportunityId: "opp1" } } as never;
    expect(opportunityPartySummaryWithPolicies(mkOpp({}), persons, [viaReflection]).product).toBe("終身保険X");
  });

  it("未成立の空案件・商品ありの案件はフォールバックしない", () => {
    expect(opportunityPartySummaryWithPolicies(mkOpp({ stage: "proposed", status: "open" }), persons, [policy]).product).toBe("");
    expect(opportunityPartySummaryWithPolicies(mkOpp({ proposalProducts: [{ ...pp, productName: "自前" }] }), persons, [policy]).product).toBe("自前");
  });

  it("カードが契約フォールバックを描画する", () => {
    render(<OpportunityCard opp={mkOpp({})} persons={persons} policies={[policy]} getContractorName={() => ""} onNavigate={() => {}} />);
    expect(screen.getByTestId("opp-card-product").textContent).toContain("終身保険X");
    expect(screen.getByTestId("opp-card-insured").textContent).toContain("伊藤 和子");
    expect(screen.getByText("架空 太郎（世帯外・知人）")).toBeTruthy();
  });
});
