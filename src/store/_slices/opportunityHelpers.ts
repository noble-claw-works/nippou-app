// =====================================================
// opportunityHelpers — opportunitySlice の永続化・純関数ヘルパ
// =====================================================
import type {
  Opportunity,
  Policy,
  ProposalProduct,
  Task,
} from "../_internal/types";
import { generateTasksOnProductAdded } from "../../utils/taskGenerator";

export function persistOpportunities(opps: Opportunity[]): void {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(
      "nippou.opportunities.v2",
      JSON.stringify(opps),
    );
  }
}

export function persistPolicies(policies: Policy[]): void {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem("nippou.policies.v1", JSON.stringify(policies));
  }
}

/**
 * proposalProducts 変更時の合計月額・タスク連動を適用した案件を返す。
 * - totalMonthlyPremium 再計算
 * - 追加商品: 商品追加トリガーでタスク生成
 * - 削除商品: scope='product' の連動タスクを削除
 */
export function applyProposalProductsChange(
  before: Opportunity,
  merged: Opportunity,
  masters: Parameters<typeof generateTasksOnProductAdded>[2],
  today: string,
): void {
  const total = (merged.proposalProducts ?? []).reduce(
    (sum, p) => sum + p.monthlyPremium,
    0,
  );
  merged.totalMonthlyPremium = total > 0 ? total : undefined;
  // 商品追加トリガー: 新規商品を検出しタスク生成
  const oldIds = new Set((before.proposalProducts ?? []).map((p) => p.id));
  const newProducts = (merged.proposalProducts ?? []).filter(
    (p) => !oldIds.has(p.id),
  );
  let addedTasks: Task[] = [];
  for (const product of newProducts) {
    const newForProduct = generateTasksOnProductAdded(
      { ...merged, tasks: [...(merged.tasks ?? []), ...addedTasks] },
      product as ProposalProduct,
      masters,
      today,
    );
    addedTasks = [...addedTasks, ...newForProduct];
  }
  // 商品削除時の連動削除: scope='product' かつ productId が削除された商品に属するタスク
  const remainingIds = new Set(
    (merged.proposalProducts ?? []).map((p) => p.id),
  );
  const removedProductIds = (before.proposalProducts ?? [])
    .filter((p) => !remainingIds.has(p.id))
    .map((p) => p.id);
  const existingTasks = (merged.tasks ?? []).filter(
    (t) =>
      !(
        t.scope === "product" &&
        t.productId &&
        removedProductIds.includes(t.productId)
      ),
  );
  merged.tasks = [...existingTasks, ...addedTasks];
}
