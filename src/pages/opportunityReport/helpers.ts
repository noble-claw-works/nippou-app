import type { Opportunity, OpportunityActivityReport } from "../../types";
import type { FormState } from "./types";

export function initForm(
  today: string,
  existing?: OpportunityActivityReport,
): FormState {
  return {
    reportDate: existing?.reportDate ?? today,
    activityType: existing?.activityType ?? "visit",
    summary: existing?.summary ?? "",
    proposalDetail: existing?.proposalDetail ?? "",
    nextAction: existing?.nextAction ?? "",
    nextActionDate: existing?.nextActionDate ?? "",
    collected: existing?.collected ?? false,
    confidence: existing?.confidence,
    deficiencyNote: existing?.deficiencyNote ?? "",
    reachedMilestones: existing?.reachedMilestones ?? {},
  };
}

// H3: 局面到達チェックの確認判定
type MilestoneKey = keyof NonNullable<OpportunityActivityReport["reachedMilestones"]>;

const MILESTONE_DATE_KEY = {
  firstConsult: "firstConsultDate",
  lifePlan: "lifePlanDate",
  proposal: "proposalDate",
  contract: "contractDate",
  established: "establishedDate",
} as const;

/** 局面の順序（0 始まり）。ステージ順: 初回相談→LP提案→提案→契約予定→契約→成立 */
const MILESTONE_RANK: Record<MilestoneKey, number> = {
  firstConsult: 0,
  lifePlan: 1,
  proposal: 2,
  contract: 4,
  established: 5,
};
const STAGE_RANK: Record<string, number> = {
  first_consult: 0,
  lifeplan: 1,
  proposed: 2,
  contract_pending: 3,
  contract: 4,
  issued: 5,
};

/**
 * 到達済み局面、または現在ステージより後ろの局面をチェックしようとした時の確認文言を返す。
 * 問題なければ null。
 */
export function milestoneCheckWarning(
  key: MilestoneKey,
  opp: Pick<Opportunity, "stage" | "milestones">,
  label: string,
): string | null {
  const reachedDate = opp.milestones?.[MILESTONE_DATE_KEY[key]];
  if (reachedDate) {
    return `「${label}」は ${reachedDate} に到達済みです。このまま再度チェックしますか？`;
  }
  const cur = STAGE_RANK[opp.stage];
  if (cur !== undefined && MILESTONE_RANK[key] > cur) {
    return `「${label}」は現在のステージより先の局面です。ステージが自動で進みますが、よろしいですか？`;
  }
  return null;
}
