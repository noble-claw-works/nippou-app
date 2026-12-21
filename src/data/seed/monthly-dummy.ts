// =====================================================
// シードデータ — 2026年度(2026/4〜2027/3)の月別ダミー目標・実績
// 達成カード列(AchievementCardRow)用。決定的な値のみ(乱数禁止)。
// 実績 = inforce 契約(startDate が該当月) / 目標 = SalesTarget(monthly)
// 12月は 1〜20日分のみ。t1(u1,u3,u4)の12月は既存 pol4 のまま(追加なし)。
// 1〜3月(2027年)は目標のみ・実績0。
// =====================================================
import type { Policy, SalesTarget } from "../../types";
import { mkPolicy } from "./policies-helpers";

const MONTHS = ["2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03"];

// 担当者 → [月目標件数, 月目標保険料, 1件の基準保険料, 担当チーム, 4〜11月の件数, 12月の件数, 世帯オフセット]
type Row = [number, number, number, string, number[], number, number];
const OWNERS: Record<string, Row> = {
  u1: [3, 40000, 13000, "t1", [2, 3, 3, 4, 2, 3, 3, 2], 0, 0],
  u3: [2, 30000, 15000, "t1", [1, 2, 2, 2, 1, 2, 3, 2], 0, 1],
  u4: [1, 10000, 10000, "t1", [0, 1, 0, 1, 1, 1, 1, 0], 0, 2],
  u2: [2, 25000, 12500, "t2", [1, 2, 2, 1, 2, 1, 2, 3], 1, 3],
  u7: [1, 12000, 12000, "t2", [0, 0, 1, 0, 0, 1, 0, 1], 1, 4],
  u8: [1, 12000, 12000, "t2", [0, 1, 0, 1, 0, 0, 1, 0], 0, 5],
  u9: [1, 15000, 15000, "t3", [1, 1, 0, 1, 1, 1, 0, 1], 0, 6],
  u10: [2, 25000, 12500, "t3", [1, 2, 2, 3, 1, 2, 2, 1], 1, 7],
  u11: [2, 25000, 12500, "t3", [2, 1, 2, 2, 1, 3, 2, 2], 1, 8],
};
// チーム月目標(t1/t2 は既存の今月目標と同値。t3 は u9+u10+u11 の合計)
const TEAMS: Record<string, [number, number]> = { t1: [6, 80000], t2: [2, 25000], t3: [5, 65000] };
const MULT = [0.9, 1.1, 1.0, 0.8, 1.2];
const PRODUCTS: [Policy["productCategory"], string, string][] = [
  ["medical", "医療保険", "アフラック"],
  ["auto", "自動車保険", "東京海上日動"],
  ["life", "定期保険", "住友生命"],
  ["cancer", "がん保険", "メットライフ生命"],
  ["fire", "火災保険", "損保ジャパン"],
];

export const DUMMY_MONTHLY_POLICIES: Policy[] = [];
Object.entries(OWNERS).forEach(([uid, [, , base, , counts, decCount, off]], oi) => {
  const perMonth = [...counts, decCount]; // 4〜11月 + 12月
  let seq = 0;
  perMonth.forEach((n, mi) => {
    for (let k = 0; k < n; k++, seq++) {
      const maxDay = mi === 8 ? 20 : 27;
      const day = ((seq * 5 + oi * 3 + mi * 2) % maxDay) + 1;
      const hh = "c" + (((seq + off) % 10) + 1);
      const [cat, name, insurer] = PRODUCTS[(seq + oi) % PRODUCTS.length];
      DUMMY_MONTHLY_POLICIES.push(
        mkPolicy(`pol_dm_${uid}_${MONTHS[mi]}_${k + 1}`, {
          householdId: hh,
          ownerId: uid,
          contractorPersonId: `p_${hh}_head`,
          insurer,
          productName: name,
          productCategory: cat,
          status: "inforce",
          startDate: `${MONTHS[mi]}-${String(day).padStart(2, "0")}`,
          monthlyPremium: Math.round((base * MULT[seq % MULT.length]) / 100) * 100,
          memo: "ダミー(月別達成カード用)",
        }),
      );
    }
  });
});

const NOW = "2026-12-21T00:00:00.000Z";
const mk = (scope: SalesTarget["scope"], ownerId: string, period: string, c: number, p: number): SalesTarget => ({
  id: `tgt_dm_${ownerId}_${period}`,
  scope,
  ownerId,
  periodType: "monthly",
  period,
  targetPolicyCount: c,
  targetPremium: p,
  memo: "ダミー(月別達成カード用)",
  createdByUserId: scope === "team" ? "u5" : "u4",
  createdAt: NOW,
  updatedAt: NOW,
});

/** 既存目標と (scope, owner, period) が重複するものは除外して返す */
export function buildDummyMonthlyTargets(existing: SalesTarget[]): SalesTarget[] {
  const has = new Set(existing.filter((t) => t.periodType === "monthly").map((t) => `${t.scope}:${t.ownerId}:${t.period}`));
  const out: SalesTarget[] = [];
  for (const m of MONTHS) {
    for (const [uid, r] of Object.entries(OWNERS)) out.push(mk("individual", uid, m, r[0], r[1]));
    for (const [tid, [c, p]] of Object.entries(TEAMS)) out.push(mk("team", tid, m, c, p));
  }
  return out.filter((t) => !has.has(`${t.scope}:${t.ownerId}:${t.period}`));
}
