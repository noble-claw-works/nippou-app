// =====================================================
// reportMilestoneDates.ts — 節目の日付を「活動（商談活動報告）」から再計算する (#305 W6 Q1)
//  - 活動が正本、日付はその結果。節目の日付 = その節目にチェックがある報告の最も早い reportDate
//  - 報告を直して節目のチェックを外したら、その報告由来の日付を消す（他の報告が同じ節目を持てばその日付へ）
//  - 報告以外（「ステージを変更」ダイアログ等）で入った日付は、報告由来と判別できる場合を除き残す
// =====================================================
import type { ContractMilestones, OpportunityActivityReport } from "../types";
import { REACHED_TO_STAGE, type ReachedMilestones } from "./opportunityProgress";
import { STAGE_MILESTONE_KEY } from "./opportunityStage";

export type ReportSnapshot = Pick<OpportunityActivityReport, "reportDate" | "reachedMilestones">;

const KEYS = Object.keys(REACHED_TO_STAGE) as Array<keyof ReachedMilestones>;

export function hasReachedMilestone(r?: ReachedMilestones): boolean {
  return !!r && KEYS.some((k) => r[k]);
}

/**
 * 案件（または商品）の milestones を、その案件の全活動報告から再計算する。
 * @param previous 編集前の報告（編集時のみ）。この報告が入れた日付は一旦外して数え直す。
 */
export function recomputeMilestonesFromReports(
  m: ContractMilestones | undefined,
  reports: OpportunityActivityReport[],
  previous?: ReportSnapshot,
): ContractMilestones {
  const out: ContractMilestones = { ...(m ?? {}) };
  const rec = out as Record<string, string | undefined>;
  for (const k of KEYS) {
    const key = STAGE_MILESTONE_KEY[REACHED_TO_STAGE[k]] as string;
    const cur = rec[key] || undefined;
    const fromPrevious = !!previous?.reachedMilestones?.[k] && cur === previous.reportDate;
    const candidates = reports.filter((r) => r.reachedMilestones?.[k]).map((r) => r.reportDate);
    if (cur && !fromPrevious) candidates.push(cur);
    const next = candidates.sort()[0];
    if (next) rec[key] = next;
    else if (cur) delete rec[key];
  }
  return out;
}
