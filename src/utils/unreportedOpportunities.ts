// =====================================================
// unreportedOpportunities.ts — 日報「商談報告まだですか？」の対象（ゲートA F-4）
//  予定と紐づかない担当の進行中案件も対象。従来は先頭 3 件で切っていたため、
//  後から作った案件が出てこなかった。全件を返し、表示側で先頭 N 件＋検索で選ぶ。
// =====================================================
import type { Opportunity, OpportunityActivityReport } from "../types";

export function selectUnreportedOpportunities(
  opportunities: Opportunity[],
  oppActivityReports: Pick<OpportunityActivityReport, "reportDate" | "userId" | "opportunityId">[],
  userId: string,
  today: string,
): Opportunity[] {
  const reported = new Set(
    oppActivityReports
      .filter((r) => r.reportDate === today && r.userId === userId)
      .map((r) => r.opportunityId),
  );
  return opportunities
    .filter((o) => o.ownerId === userId && o.status === "open" && !reported.has(o.id))
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}

/** 案件名の部分一致（空白区切りの AND・大文字小文字無視） */
export function searchOpportunities(list: Opportunity[], query: string): Opportunity[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return list.filter((o) => terms.every((t) => o.title.toLowerCase().includes(t)));
}
