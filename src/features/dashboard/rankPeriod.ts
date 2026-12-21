// =====================================================
// rankPeriod.ts — ランク別売上の期間別系列（年間=12か月 / 四半期=週 / 月次=日）
// 契約（確定）は periodSplit の日次確定と同じ重みで按分 → 達成ペースの確定と必ず一致。
// 未契約 S/A/B/C も同じ重みで月値を日へ按分し、週は日の合計。年間は getRankSalesData そのまま。
// 契約が 0 の点（未確定月・12月の21日以降）は見込み（淡色）。12月は 1〜20 日が契約、21 日以降が未契約の見込み。
// =====================================================
import type { PeriodType } from '../../utils/salesPeriod';
import { CURRENT_MONTH_INDEX, RANKS, getRankSalesData, isForecastMonthIndex, type RankSalesMonth, type RankSalesScope } from './rankSalesDummy';
import {
  DATA_FISCAL_YEAR, allocate, dayWeights, daysInMonth, fiscalIdx, fiscalYearOf, getPeriodSeries,
  isFutureDay, parseRange, type Granularity,
} from './periodSplit';

export interface RankPeriodSeries {
  granularity: Granularity;
  rows: RankSalesMonth[];
  /** rows と同じ並びの見込みフラグ */
  forecast: boolean[];
  todayIdx: number;
  caption: string;
}

type Part = Pick<RankSalesMonth, 'S' | 'A' | 'B' | 'C' | 'contract'>;
const KEYS = ['S', 'A', 'B', 'C', 'contract'] as const;
const ZERO: Part = { S: 0, A: 0, B: 0, C: 0, contract: 0 };

/** 月の各項目を日へ按分（データ年度外は 0） */
function monthDays(scope: RankSalesScope, y: number, m: number): Part[] {
  const n = daysInMonth(y, m);
  if (fiscalYearOf(y, m) !== DATA_FISCAL_YEAR) return Array.from({ length: n }, () => ZERO);
  const row = getRankSalesData(scope)[fiscalIdx(m)];
  const w = dayWeights(y, m);
  // 当月（12月）: 契約は今日まで、未契約（見込み）は明日以降の日へ。他月は全日で按分
  const cur = fiscalIdx(m) === CURRENT_MONTH_INDEX;
  const wFor = (k: (typeof KEYS)[number]) => (cur ? w.map((x, i) => (isFutureDay(y, m, i + 1) === (k !== 'contract') ? x : 0)) : w);
  const split = Object.fromEntries(KEYS.map(k => [k, allocate(row[k], wFor(k))])) as Record<(typeof KEYS)[number], number[]>;
  return Array.from({ length: n }, (_, i) => ({ S: split.S[i], A: split.A[i], B: split.B[i], C: split.C[i], contract: split.contract[i] }));
}

const toRow = (month: string, p: Part): RankSalesMonth => {
  const uncontracted = p.S + p.A + p.B + p.C;
  return { month, ...p, uncontracted, total: uncontracted + p.contract };
};
const add = (a: Part, b: Part): Part => ({ S: a.S + b.S, A: a.A + b.A, B: a.B + b.B, C: a.C + b.C, contract: a.contract + b.contract });

export function getRankPeriodSeries(scope: RankSalesScope, type: PeriodType, period: string): RankPeriodSeries {
  if (type === 'annual') {
    const rows = getRankSalesData(scope);
    return { granularity: 'month', rows, forecast: rows.map((_, i) => isForecastMonthIndex(i)), todayIdx: -1, caption: '年度順（4月〜3月）' };
  }
  const { y, m, months } = parseRange(type, period);
  const days: { m: number; d: number; dow: number; p: Part }[] = [];
  for (let k = 0; k < months; k++) {
    monthDays(scope, y, m + k).forEach((p, i) => days.push({ m: m + k, d: i + 1, dow: new Date(y, m + k - 1, i + 1).getDay(), p }));
  }
  const base = getPeriodSeries(scope, type, period); // ラベル・今日の位置を達成ペースと共有
  if (type === 'monthly') {
    const rows = days.map(x => toRow(`${x.m}/${x.d}`, x.p));
    return { granularity: 'day', rows, forecast: rows.map(r => r.contract === 0), todayIdx: base.todayIdx, caption: base.caption };
  }
  const weeks: { label: string; p: Part }[] = [];
  days.forEach((x, i) => {
    if (i === 0 || x.dow === 1) weeks.push({ label: `${x.m}/${x.d}`, p: ZERO });
    weeks[weeks.length - 1].p = add(weeks[weeks.length - 1].p, x.p);
  });
  const rows = weeks.map(w => toRow(w.label, w.p));
  return { granularity: 'week', rows, forecast: rows.map(r => r.contract === 0), todayIdx: base.todayIdx, caption: base.caption };
}

export const RANK_KEYS = RANKS.map(r => r.key);
