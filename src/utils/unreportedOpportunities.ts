// =====================================================
// unreportedOpportunities.ts — 日報「商談報告まだですか？」の対象（ゲートA F-4）
//  予定と紐づかない担当の進行中案件も対象。従来は先頭 3 件で切っていたため、
//  後から作った案件が出てこなかった。全件を返し、表示側で先頭 N 件＋検索で選ぶ。
// =====================================================
import type { Household, Opportunity, OpportunityActivityReport, Person } from "../types";
import { PRODUCT_CATEGORY_LABELS } from "../components/opportunity/proposalProductMeta";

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

export interface OpportunitySearchContext {
  customers?: Pick<Household, "id" | "name">[];
  persons?: Pick<Person, "id" | "householdId" | "name" | "kana">[];
}

/** 検索対象の文字列（案件名・世帯名・顧客名・商品名/保険会社/商品カテゴリ） */
function haystackOf(o: Opportunity, ctx: OpportunitySearchContext): string {
  const parts: string[] = [o.title];
  const hh = ctx.customers?.find((c) => c.id === o.householdId);
  if (hh) parts.push(hh.name);
  for (const p of ctx.persons ?? []) {
    if (p.householdId === o.householdId) parts.push(p.name, p.kana ?? "");
  }
  for (const c of o.productCategories ?? []) parts.push(PRODUCT_CATEGORY_LABELS[c] ?? "");
  for (const pp of o.proposalProducts ?? []) {
    parts.push(pp.productName ?? "", pp.insurer ?? "", PRODUCT_CATEGORY_LABELS[pp.productCategory] ?? "");
  }
  return parts.join(" ").replace(/\s+/g, "").toLowerCase();
}

/**
 * 部分一致（空白区切りの AND・大文字小文字無視）。r3 ⑥: 案件名に加え
 * 世帯名・顧客名・商品名/カテゴリ（例「学資」）でも引けるようにする。
 */
export function searchOpportunities(
  list: Opportunity[],
  query: string,
  ctx: OpportunitySearchContext = {},
): Opportunity[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return list.filter((o) => {
    const hay = haystackOf(o, ctx);
    return terms.every((t) => hay.includes(t));
  });
}
