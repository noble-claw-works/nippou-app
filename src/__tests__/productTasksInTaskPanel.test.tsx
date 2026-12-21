import { useState } from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { TasksTab } from "../pages/OpportunityDetailPage/TasksTab";
import { ProductsTab } from "../pages/OpportunityDetailPage/ProductsTab";
import { visibleOpportunityTasks } from "../utils/oppTaskGroups";
import type { Opportunity, Task } from "../types";

const mk = (id: string, title: string, extra: Partial<Task>): Task =>
  ({
    id,
    title,
    done: false,
    priority: "medium",
    rolledOver: false,
    scope: "opportunity",
    createdAt: "2026-12-01",
    updatedAt: "2026-12-01",
    ...extra,
  }) as Task;

const base = {
  id: "o1",
  ownerId: "u1",
  proposalProducts: [
    { id: "p1", productName: "介護保険", productCategory: "medical", insurer: "あんしん生命" },
  ],
  tasks: [
    mk("t1", "ニーズ分析シート作成", {}),
    mk("t2", "告知書取得", { scope: "product", productId: "p1", dueDate: "2026-12-28" }),
    mk("t3", "証券回収", { scope: "product", productId: "p1" }),
  ],
} as unknown as Opportunity;

function Harness() {
  const [opp, setOpp] = useState(base);
  const toggle = (id: string, done: boolean) =>
    setOpp((o) => ({ ...o, tasks: o.tasks!.map((t) => (t.id === id ? { ...t, done } : t)) }));
  return (
    <>
      <TasksTab opp={opp} onToggle={toggle} onAdd={() => {}} onUpdate={() => {}} onRemove={() => {}} />
      <ProductsTab opp={opp} persons={[]} onAdd={() => {}} onEdit={() => {}} onDelete={() => {}} onToggleTask={toggle} />
    </>
  );
}

describe("商品付帯タスクをタスク管理にも表示", () => {
  it("タスク管理に商品見出しと付帯タスクが出て、件数が表示件数と一致", () => {
    render(<Harness />);
    const group = screen.getByTestId("task-product-group");
    expect(within(group).getByText("介護保険")).toBeTruthy();
    expect(within(group).getByText("告知書取得")).toBeTruthy();
    expect(screen.getByText(/タスク管理 \(0\/3\)/)).toBeTruthy();
    expect(visibleOpportunityTasks(base)).toHaveLength(3);
  });

  it("商品カード側でチェックするとタスク管理側にも反映される", () => {
    render(<Harness />);
    const card = screen.getByTestId("pp-tasks");
    fireEvent.click(within(card).getByRole("checkbox", { name: "告知書取得を完了にする" }));
    const group = screen.getByTestId("task-product-group");
    expect((within(group).getByRole("checkbox", { name: "告知書取得を完了にする" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/タスク管理 \(1\/3\)/)).toBeTruthy();
  });

  it("タスク管理側でチェックすると商品カード側にも反映される", () => {
    render(<Harness />);
    const group = screen.getByTestId("task-product-group");
    fireEvent.click(within(group).getByRole("checkbox", { name: "証券回収を完了にする" }));
    const card = screen.getByTestId("pp-tasks");
    expect(within(card).getByRole("checkbox", { name: "証券回収を完了にする" }).getAttribute("aria-checked")).toBe("true");
  });
});
