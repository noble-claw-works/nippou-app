// W6 ⑥: 「契約発行（受注）」ボタンは段が契約予定/契約のときだけ出す
import type { Opportunity } from "../../types";
import { currentStage } from "../../utils/currentStage";

export function canQuickIssue(opp: Opportunity): boolean {
  const st = currentStage(opp);
  return (
    (st === "contract_pending" || st === "contract") &&
    (opp.proposalProducts?.length ?? 0) > 0
  );
}
