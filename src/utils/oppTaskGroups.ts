import type { Opportunity, Task } from "../types";

export interface ProductTaskGroup {
  productId: string;
  productName: string;
  tasks: Task[];
}

/** 案件詳細のタスク管理に出す案件タスク（商品付帯を除く） */
export function opportunityScopeTasks(opp: Opportunity): Task[] {
  return (opp.tasks ?? []).filter((t) => t.scope !== "product");
}

/** 商品付帯タスクを商品ごとにまとめる（提案商品の並び順。商品が消えている場合は末尾にまとめる） */
export function productTaskGroups(opp: Opportunity): ProductTaskGroup[] {
  const productTasks = (opp.tasks ?? []).filter((t) => t.scope === "product");
  const groups: ProductTaskGroup[] = [];
  for (const pp of opp.proposalProducts ?? []) {
    const tasks = productTasks.filter((t) => t.productId === pp.id);
    if (tasks.length > 0)
      groups.push({ productId: pp.id, productName: pp.productName, tasks });
  }
  const known = new Set((opp.proposalProducts ?? []).map((p) => p.id));
  const orphan = productTasks.filter((t) => !t.productId || !known.has(t.productId));
  if (orphan.length > 0)
    groups.push({ productId: "", productName: "商品付帯タスク", tasks: orphan });
  return groups;
}

/** タスク管理に表示する全タスク（案件 + 商品付帯）。件数表示はこれを基準にする */
export function visibleOpportunityTasks(opp: Opportunity): Task[] {
  return [
    ...opportunityScopeTasks(opp),
    ...productTaskGroups(opp).flatMap((g) => g.tasks),
  ];
}
