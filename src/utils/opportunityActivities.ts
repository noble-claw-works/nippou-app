// =====================================================
// opportunityActivities.ts — 案件詳細の活動履歴（日報 TimeBlock の opportunityId 紐付け）
//  ゲートA 指摘B/E: 操作時刻ではなく日報の日付（＝伝票の商談日・報告日・到達日）を付けて返す。
//  並びは日付の新しい順 → 同日内は時刻の新しい順。
// =====================================================
import type { DailyReport, TimeBlock } from "../types";

export type OpportunityActivity = TimeBlock & { date: string };

export function collectOpportunityActivities(
  reports: Pick<DailyReport, "date" | "blocks">[],
  opportunityId: string | undefined,
): OpportunityActivity[] {
  if (!opportunityId) return [];
  return reports
    .flatMap((r) => (r.blocks ?? []).map((b) => ({ ...b, date: r.date })))
    .filter((b) => b.opportunityId === opportunityId)
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime),
    );
}

/** 活動履歴の見出し: 日付（yyyy/MM/dd）＋時刻（時刻未入力なら日付のみ） */
export function formatActivityWhen(
  b: Pick<OpportunityActivity, "date" | "startTime" | "endTime" | "timeUnspecified">,
): string {
  const d = b.date ? b.date.replace(/-/g, "/") : "";
  if (b.timeUnspecified || !b.startTime) return d;
  const t = b.endTime && b.endTime !== b.startTime ? `${b.startTime}–${b.endTime}` : b.startTime;
  return d ? `${d} ${t}` : t;
}
