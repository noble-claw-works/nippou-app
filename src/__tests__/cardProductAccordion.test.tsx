import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { OpportunityCard } from "../pages/opportunities/OpportunityCard";

const task = (id: string, productId: string | undefined, done = false) => ({
  id, title: "T" + id, done, scope: productId ? "product" : "opportunity", productId,
});
const baseOpp = {
  id: "o", householdId: "h", ownerId: "u", title: "t", stage: "proposed", status: "open", confidence: "A",
  contractorPersonId: "p1", productCategories: [], createdAt: "2026-01-01", updatedAt: "2026-01-01",
  proposalProducts: [
    { id: "a", productName: "定期保険A", productCategory: "life", monthlyPremium: 3000, milestones: { applicationDate: "2027-01-10", contractDate: "2027-02-01" } },
    { id: "b", productName: "医療保険B", productCategory: "life", monthlyPremium: 0 },
  ],
  tasks: [task("1", "a", true), task("2", "a"), task("3", "b"), task("4", undefined)],
};

function Wrapper({ onNavigate = () => {} }: { onNavigate?: (id: string) => void }) {
  const [opp, setOpp] = useState(baseOpp);
  const toggle = (_o: string, id: string, done: boolean) =>
    setOpp((o) => ({ ...o, tasks: o.tasks.map((t) => (t.id === id ? { ...t, done } : t)) }));
  return <OpportunityCard opp={opp as never} persons={[{ id: "p1", name: "甲" }]} users={[]} getContractorName={() => ""} onNavigate={onNavigate} onToggleTask={toggle} />;
}

describe("案件カード: 商品アコーディオン", () => {
  it("既定で商品一覧が表示され、各商品のタスクは閉じている", () => {
    render(<Wrapper />);
    expect(screen.queryByTestId("card-products-toggle")).toBeNull();
    expect(screen.getByTestId("opp-card-product").querySelectorAll("li").length).toBe(2);
    expect(screen.getByTestId("opp-card-product-accordion").textContent).toContain("2件");
    expect(screen.getByTestId("card-product-tasks-toggle-a").getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("card-product-tasklist-a")).toBeNull();
    expect(screen.queryByTestId("card-product-rank-a")).toBeNull();
    expect(screen.queryByText(/商品を見る|商品を閉じる/)).toBeNull();
    expect(screen.queryByRole("button",{name:/商品を(見る|閉じる)/})).toBeNull();
  });
  it("全商品の行に n/m・最も進んだ日付が出る", () => {
    render(<Wrapper />);
    const a = screen.getByTestId("card-product-a");
    expect(a.textContent).toContain("定期保険A");
    expect(a.textContent).toContain("タスク 1/2");
    expect(a.textContent).toContain("¥3,000/月");
    expect(screen.getByTestId("card-product-date-a").textContent).toContain("契約日 2027-02-01");
    expect(screen.getByTestId("card-product-b").textContent).toContain("タスク 0/1");
  });
  it("商品の入れ子を開くとその商品のタスクだけ出る（既定は閉）", () => {
    render(<Wrapper />);
    expect(screen.queryByTestId("card-product-tasklist-a")).toBeNull();
    fireEvent.click(screen.getByTestId("card-product-tasks-toggle-a"));
    const l = screen.getByTestId("card-product-tasklist-a");
    expect(l.textContent).toContain("T2");
    expect(l.textContent).not.toContain("T3");
    expect(l.textContent).not.toContain("T4");
  });
  it("チェックで n/m が更新される", () => {
    render(<Wrapper />);
    fireEvent.click(screen.getByTestId("card-product-tasks-toggle-a"));
    fireEvent.click(within(screen.getByTestId("card-product-tasklist-a")).getByLabelText("タスク完了: T2"));
    expect(screen.getByTestId("card-product-a").textContent).toContain("タスク 2/2");
  });
  it("開閉で案件詳細へ遷移しない", () => {
    const nav = vi.fn();
    render(<Wrapper onNavigate={nav} />);
    fireEvent.click(screen.getByTestId("card-product-tasks-toggle-b"));
    fireEvent.click(within(screen.getByTestId("card-product-tasklist-b")).getByLabelText("タスク完了: T3"));
    expect(nav).not.toHaveBeenCalled();
  });
});