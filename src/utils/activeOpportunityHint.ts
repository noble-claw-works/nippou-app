// =====================================================
// activeOpportunityHint — 新規案件作成時の「同世帯に進行中の案件があります」案内の判定（純関数）(#305 e)
// 作成は止めない（非ブロッキング）。同一対象者かつ同一保険会社の商品を持つ案件は highlight=true。
// =====================================================
import type { Opportunity, OpportunityStage } from "../types";
import { effectiveStage } from "./opportunityStage";

export interface ActiveOppHint {
  opp: Opportunity;
  stage: OpportunityStage;
  /** 同一対象者かつ同一保険会社の商品を持つ（＝同じ案件の進捗報告である可能性が高い） */
  highlight: boolean;
}

export interface DraftHintInput {
  targetPersonIds: string[];
  /** 下書きの商品の保険会社（マスタID優先・名称も照合） */
  insurers: Array<{ insurerId?: string; insurer?: string }>;
}

function isOpen(opp: Opportunity): boolean {
  const st = effectiveStage(opp);
  return opp.status !== "won" && opp.status !== "lost" && st !== "issued" && st !== "lost";
}

export function findActiveOpportunityHints(
  opportunities: Opportunity[],
  householdId: string | undefined,
  draft: DraftHintInput = { targetPersonIds: [], insurers: [] },
): ActiveOppHint[] {
  if (!householdId) return [];
  const targets = new Set(draft.targetPersonIds);
  const ids = new Set(draft.insurers.map((i) => i.insurerId).filter(Boolean) as string[]);
  const names = new Set(draft.insurers.map((i) => i.insurer?.trim()).filter(Boolean) as string[]);
  return opportunities
    .filter((o) => o.householdId === householdId && isOpen(o))
    .map((opp) => {
      const highlight =
        targets.size > 0 &&
        (ids.size > 0 || names.size > 0) &&
        opp.proposalProducts.some(
          (p) =>
            targets.has(p.insuredPersonId) &&
            ((p.insurerId != null && ids.has(p.insurerId)) || names.has((p.insurer ?? "").trim())),
        );
      return { opp, stage: effectiveStage(opp), highlight };
    })
    .sort((a, b) => Number(b.highlight) - Number(a.highlight));
}
