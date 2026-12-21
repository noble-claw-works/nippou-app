import type { Opportunity, OpportunityActivityReport } from "../../types";
import type { FormState } from "./types";
import { DEFAULT_CONFIDENCE } from "../../utils/householdBatchEntry";

export function initForm(
  today: string,
  existing?: OpportunityActivityReport,
): FormState {
  return {
    reportDate: existing?.reportDate ?? today,
    activityType: existing?.activityType ?? "visit",
    summary: existing?.summary ?? "",
    startTime: existing?.startTime ?? "",
    endTime: existing?.endTime ?? "",
    proposalDetail: existing?.proposalDetail ?? "",
    nextAction: existing?.nextAction ?? "",
    nextActionDate: existing?.nextActionDate ?? "",
    collected: existing?.collected ?? false,
    // 新規の報告は C を既定にする。既存報告の未設定はそのまま（書き換えない）
    confidence: existing ? existing.confidence : DEFAULT_CONFIDENCE,
    deficiencyNote: existing?.deficiencyNote ?? "",
    reachedMilestones: existing?.reachedMilestones ?? {},
  };
}

/**
 * W6 ③: 報告日の既定。案件の次回アポ日（nextActionDate）が今日以前ならその日、なければ今日。
 * 未来のアポ日は「まだ起きていない活動」なので既定にしない。
 */
export function defaultReportDate(
  opp: { nextActionDate?: string } | undefined,
  today: string,
): string {
  const d = opp?.nextActionDate;
  return d && d <= today ? d : today;
}

// H3: 局面到達チェックの確認判定
type MilestoneKey = keyof NonNullable<OpportunityActivityReport["reachedMilestones"]>;

const MILESTONE_DATE_KEY = {
  firstConsult: "firstConsultDate",
  lifePlan: "lifePlanDate",
  proposal: "proposalDate",
  revision: "revisionDate",
  application: "applicationDate",
  contract: "contractDate",
  established: "establishedDate",
} as const;

/** 局面の順序（0 始まり）。ステージ順: 初回相談→LP提案→提案→修正→契約予定→契約→成立 */
const MILESTONE_RANK: Record<MilestoneKey, number> = {
  firstConsult: 0,
  lifePlan: 1,
  proposal: 2,
  revision: 3,
  application: 4,
  contract: 5,
  established: 6,
};
const STAGE_RANK: Record<string, number> = {
  first_consult: 0,
  lifeplan: 1,
  proposed: 2,
  revising: 3,
  contract_pending: 4,
  contract: 5,
  issued: 6,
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
    return `「${label}」はすでに ${reachedDate} に到達済みです。この報告でもチェックすると、この活動に「到達」として記録されますが、案件の到達日は ${reachedDate} のまま変わりません。チェックしますか？`;
  }
  const cur = STAGE_RANK[opp.stage];
  if (cur !== undefined && MILESTONE_RANK[key] > cur) {
    return `「${label}」は、案件の今のステージより先です。チェックすると、案件のステージが「${label}」まで進みます。よろしいですか？`;
  }
  return null;
}
