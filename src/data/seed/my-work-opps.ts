// =====================================================
// シードデータ — マイワーク用ダミー（霧島 遥・u1 の既存案件へ上書き）
//  営業実績・ダッシュボードの集計に影響しないよう、新規案件・商品・日付は足さない。
//  足すのは「タスク」「最終更新日」「次アクション」だけ（乱数なし）:
//   ・期限切れ／今日／今週／それ以降のタスク、商品タスク（scope=product）
//   ・動きが止まっている案件（opp2: 16日更新なし / opp11: 次アクション未設定）
// =====================================================
import type { Opportunity, Task, TaskScope } from "../../types";
import { d, f } from "./helpers";

let seq = 0;
function task(
  title: string,
  dueDate: string,
  scope: TaskScope,
  opts: { productId?: string; done?: boolean; priority?: Task["priority"] } = {},
): Task {
  seq += 1;
  return {
    id: `tsk_mw${seq}`,
    title,
    done: opts.done ?? false,
    ...(opts.done ? { doneDate: d(1), doneBy: "u1" } : {}),
    dueDate,
    ownerId: "u1",
    priority: opts.priority ?? "medium",
    rolledOver: false,
    scope,
    ...(opts.productId ? { productId: opts.productId } : {}),
    createdAt: d(10) + "T09:00:00",
  };
}

const PATCHES: Record<string, (o: Opportunity) => Opportunity> = {
  // 動きが止まっている: 最終更新が16日前
  opp2: (o) => ({ ...o, updatedAt: d(16) + "T10:00:00" }),
  opp3: (o) => ({
    ...o,
    tasks: [
      ...(o.tasks ?? []),
      task("初回保険料の入金確認", d(1), "product", { productId: "pp4", priority: "high" }),
      task("証券の受領", f(4), "product", { productId: "pp4" }),
    ],
  }),
  opp9: (o) => ({
    ...o,
    tasks: [...(o.tasks ?? []), task("契約書類の返送確認", f(9), "product", { productId: "pp6" })],
  }),
  // 動きが止まっている: 次アクション未設定
  opp11: (o) => ({ ...o, nextAction: undefined, nextActionDate: undefined }),
  opp_demo1: (o) => ({
    ...o,
    tasks: [
      ...(o.tasks ?? []),
      task("修正見積書を送付", d(3), "opportunity", { priority: "high" }),
      task("告知内容の事前確認", d(0), "product", { productId: "pp_demo1_medical" }),
      task("車両情報の確認", f(2), "product", { productId: "pp_demo1_auto" }),
      task("診査の日程を確定", f(3), "product", { productId: "pp_demo1_life" }),
      task("申込書へ署名をもらう", f(10), "product", { productId: "pp_demo1_life" }),
      task("設計書の最終版を作成", d(1), "product", { productId: "pp_demo1_life", done: true }),
    ],
  }),
};

/** マイワーク提案用のダミー（霧島 遥）を既存案件へ重ねる */
export function withMyWorkDummy(o: Opportunity): Opportunity {
  const p = PATCHES[o.id];
  return p ? p(o) : o;
}
