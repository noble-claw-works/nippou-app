// W6 ⑥: 「契約発行（受注）」ボタンは段が契約予定/契約のときだけ出す
// 商品が0件のときもボタンは出し、押せない状態にして理由を示す（r11b B5）
import type { Opportunity } from "../../types";
import { currentStage } from "../../utils/currentStage";

/** ボタンを表示するか（段のみで決める） */
export function showQuickIssue(opp: Opportunity): boolean {
  const st = currentStage(opp);
  return st === "contract_pending" || st === "contract";
}

/** ボタンを押せるか（表示条件＋提案商品が1件以上） */
export function canQuickIssue(opp: Opportunity): boolean {
  return showQuickIssue(opp) && (opp.proposalProducts?.length ?? 0) > 0;
}

export const QUICK_ISSUE_NO_PRODUCT_HINT =
  "提案商品を追加すると契約発行できます";
