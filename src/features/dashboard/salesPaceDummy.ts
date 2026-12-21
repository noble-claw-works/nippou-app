// =====================================================
// salesPaceDummy.ts — 売上 目標達成ペース（デモ用・決定的ダミー）
// 計算は純関数 calcPaceSeries に分離。乱数は使わない。
// =====================================================
import { FISCAL_MONTH_LABELS } from '../salesPerf/constants';
import { getRankSalesData, type RankSalesScope } from './rankSalesDummy';

export type SalesPaceScope = RankSalesScope;

/** デモ当日: 2026年12月 = 年度9か月目。確定済みは4月〜11月の8か月 */
export const CLOSED_MONTHS = 8;

export interface PacePoint {
  month: string;
  /** 月次確定売上（未確定月は null） */
  monthly: number | null;
  /** 累積確定売上（未確定月は null） */
  cumulative: number | null;
  /** 目標ペース（累積・12か月全部） */
  pace: number;
  /** 累積 − ペース（未確定月は null） */
  diff: number | null;
  /** 塗り用: min(累積, ペース) / max(累積−ペース, 0) / max(ペース−累積, 0) */
  base: number | null;
  lead: number | null;
  lag: number | null;
}

export interface PaceSummary {
  month: string;
  cumulative: number;
  pace: number;
  diff: number;
  /** ペース比（%）: (累積/ペース − 1) × 100 */
  ratioPct: number;
  ahead: boolean;
}

/** 純関数: 年間目標・月次確定(12要素, 未確定は無視)・確定月数 → 12点の系列 */
export function calcPaceSeries(
  annualTarget: number,
  monthlyActuals: number[],
  closedMonths: number,
): PacePoint[] {
  let cum = 0;
  return Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    const pace = (annualTarget * n) / 12;
    const month = FISCAL_MONTH_LABELS[n];
    if (n > closedMonths) {
      return { month, monthly: null, cumulative: null, pace, diff: null, base: null, lead: null, lag: null };
    }
    const monthly = monthlyActuals[i] ?? 0;
    cum += monthly;
    const diff = cum - pace;
    return {
      month, monthly, cumulative: cum, pace, diff,
      base: Math.min(cum, pace),
      lead: Math.max(diff, 0),
      lag: Math.max(-diff, 0),
    };
  });
}

/** 最新確定月の状態サマリ */
export function calcPaceSummary(series: PacePoint[]): PaceSummary | null {
  const last = [...series].reverse().find(p => p.cumulative !== null);
  if (!last || last.cumulative === null || last.diff === null) return null;
  return {
    month: last.month,
    cumulative: last.cumulative,
    pace: last.pace,
    diff: last.diff,
    ratioPct: (last.cumulative / last.pace - 1) * 100,
    ahead: last.diff >= 0,
  };
}

/** チームの月次確定（円）: 序盤は先行 → 9月に一度ペース割れ → 11月に回復 */
const TEAM_MONTHLY = [
  17_000_000, 18_000_000, 16_000_000, 15_000_000, 11_000_000, 12_000_000,
  17_000_000, 16_500_000, 0, 0, 0, 0,
];

/** 年間目標（円）。11月時点: 個人 +7.5% 先行 / チーム +2.1% 先行 / 全社 −3.1% 遅れ */
export const ANNUAL_TARGETS: Record<SalesPaceScope, number> = {
  personal: 48_700_000,
  team: 180_000_000,
  company: 1_080_000_000,
};

export function getMonthlyActuals(scope: SalesPaceScope): number[] {
  if (scope === 'team') return TEAM_MONTHLY;
  return getRankSalesData(scope).map(r => r.total);
}

export function getSalesPaceSeries(scope: SalesPaceScope): PacePoint[] {
  return calcPaceSeries(ANNUAL_TARGETS[scope], getMonthlyActuals(scope), CLOSED_MONTHS);
}

export const SALES_PACE_SCOPE_LABEL: Record<SalesPaceScope, string> = {
  personal: '個人',
  team: 'チーム',
  company: '全社',
};
