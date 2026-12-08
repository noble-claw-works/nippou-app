// =====================================================
// opportunityCreation.ts — 新規案件作成時の「商談日」（伝票の日付）の扱い（ゲートA D-1・項目5）
//  作成時に選んだ初期ステージの到達日＝商談日を、ステージ履歴・初回活動の日付に使う。
// =====================================================
import { format } from "date-fns";
import type { Opportunity, TimeBlock } from "../types";
import { STAGE_META } from "../components/opportunity/stageMeta";
import type { StageActivityStore } from "./stageChangeActivity";

/** 作成時の初回活動ブロック（時刻未入力＝日付のみ表示） */
export function buildCreatedActivityBlock(
  reportId: string,
  opp: Pick<Opportunity, "id" | "title" | "stage" | "memo">,
): Omit<TimeBlock, "id"> {
  const label = STAGE_META[opp.stage]?.label ?? opp.stage;
  const memo = opp.memo?.trim();
  return {
    reportId,
    type: "meeting",
    startTime: "09:00",
    endTime: "09:00",
    timeUnspecified: true,
    title: `案件作成: ${label}（${opp.title}）`,
    memo: memo ?? "",
    isPlanned: false,
    isActual: true,
    attachments: [],
    opportunityId: opp.id,
  };
}

/** 商談日（yyyy-MM-dd）の日報に初回活動を 1 件記録する。日報が無ければ作る */
export function recordCreatedActivity(
  store: StageActivityStore,
  opp: Pick<Opportunity, "id" | "title" | "stage" | "memo" | "ownerId">,
  date: string,
): void {
  const userId = opp.ownerId || store.currentUserId;
  const report =
    store.reports.find((r) => r.userId === userId && r.date === date) ??
    store.createReport(userId, date);
  store.addBlock(report.id, buildCreatedActivityBlock(report.id, opp));
}

export function todayYmd(now: Date = new Date()): string {
  return format(now, "yyyy-MM-dd");
}
