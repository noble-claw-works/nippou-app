// =====================================================
// periodSplit.ts — 売上 目標達成ペースの期間別系列（年間=12か月 / 四半期=週 / 月次=日）
// 月次確定（getConfirmedMonthly）を日→週へ決定的に按分する純関数群。乱数なし。
// 日の合計＝週の合計＝月の値、12か月の合計＝年間値。年間は既存の getSalesPaceSeries をそのまま返す。
// 年度は4月始まり。ダミーデータは FY2026（2026年4月〜2027年3月）の1年度分だけ。
// =====================================================
import type { PeriodType } from '../../utils/salesPeriod';
import { getConfirmedMonthly } from './rankSalesDummy';
import {
  ANNUAL_TARGETS, CLOSED_MONTHS, getSalesPaceSeries, type PacePoint, type SalesPaceScope,
} from './salesPaceDummy';

/** デモの基準日（今日） */
export const DEMO_TODAY = { y: 2026, m: 12, d: 21 };
export const DATA_FISCAL_YEAR = 2026;

export type Granularity = 'month' | 'week' | 'day';

export interface PeriodSeries {
  granularity: Granularity;
  points: PacePoint[];
  /** この期間の目標（円）= 年間目標 ÷ (1 | 4 | 12) */
  target: number;
  /** 今日を含む点の index（なければ -1） */
  todayIdx: number;
  /** 見出し補足（例「2026年12月（日別）」） */
  caption: string;
}

/** 暦月(1..12) → 年度内の月index（4月=0 … 3月=11） */
export const fiscalIdx = (m: number) => (m + 8) % 12;
export const fiscalYearOf = (y: number, m: number) => (m >= 4 ? y : y - 1);
export const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate();
const key = (y: number, m: number, d: number) => y * 10000 + m * 100 + d;
const TODAY_KEY = key(DEMO_TODAY.y, DEMO_TODAY.m, DEMO_TODAY.d);
/** 基準日（今日）以降の日か＝まだ確定していない日（確定は前日まで） */
export const isFutureDay = (y: number, m: number, d: number) => key(y, m, d) >= TODAY_KEY;

/** 期間の目標（円）。年間÷12 / 年間÷4 / 年間そのまま */
export function periodTarget(scope: SalesPaceScope, type: PeriodType): number {
  const annual = ANNUAL_TARGETS[scope];
  return type === 'monthly' ? Math.round(annual / 12) : type === 'quarterly' ? Math.round(annual / 4) : annual;
}

/** 最大剰余法: total を weights 比で整数按分（合計は必ず total に一致） */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map(w => (total * w) / sum);
  const out = raw.map(Math.floor);
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) out[order[k].i] += 1;
  return out;
}

/** 月の確定売上が存在するか（データ年度内で、確定が入っている4〜12月のみ。12月は 1〜20 日の途中確定） */
function monthActual(scope: SalesPaceScope, y: number, m: number): number | null {
  if (fiscalYearOf(y, m) !== DATA_FISCAL_YEAR || fiscalIdx(m) >= CLOSED_MONTHS) return null;
  return getConfirmedMonthly(scope)[fiscalIdx(m)];
}

/** 日への按分の重み（土日は 0.2 倍・正弦波の揺れ。決定的） */
export function dayWeights(y: number, m: number): number[] {
  return Array.from({ length: daysInMonth(y, m) }, (_, i) => {
    const dow = new Date(y, m - 1, i + 1).getDay();
    return Math.round((dow === 0 || dow === 6 ? 0.2 : 1) * (1 + 0.3 * Math.sin((i + 1) * 1.7 + m)) * 1000);
  });
}

/** 月の日別売上（円）。確定していない月・未来日は null。日の合計＝月の値 */
export function getDailyActuals(scope: SalesPaceScope, y: number, m: number): (number | null)[] {
  const n = daysInMonth(y, m);
  const total = monthActual(scope, y, m);
  if (total === null) return Array(n).fill(null);
  // 未来日は重み 0 で按分 → 当月は「今日まで」の日の合計＝月の値
  const w = dayWeights(y, m).map((x, i) => (key(y, m, i + 1) >= TODAY_KEY ? 0 : x));
  return allocate(total, w).map((v, i) => (key(y, m, i + 1) >= TODAY_KEY ? null : v));
}

/** 累積・ペース・差分・塗りを付けて PacePoint 化（null=実績なし。ペースは等間隔の直線） */
export function buildSeries(target: number, labels: string[], values: (number | null)[]): PacePoint[] {
  let cum = 0;
  return labels.map((month, i) => {
    const pace = (target * (i + 1)) / labels.length;
    const v = values[i];
    if (v === null) return { month, monthly: null, cumulative: null, pace, diff: null, base: null, lead: null, lag: null };
    cum += v;
    const diff = cum - pace;
    return { month, monthly: v, cumulative: cum, pace, diff, base: Math.min(cum, pace), lead: Math.max(diff, 0), lag: Math.max(-diff, 0) };
  });
}

/** period 文字列 → [開始月, 月数, 年]。monthly 'YYYY-MM' / quarterly 'YYYY-Qn' */
export function parseRange(type: PeriodType, period: string): { y: number; m: number; months: number } {
  if (type === 'quarterly') {
    const [y, q] = period.split('-Q').map(Number);
    return { y, m: (q - 1) * 3 + 1, months: 3 };
  }
  const [y, m] = period.split('-').map(Number);
  return { y, m, months: 1 };
}

interface Day { y: number; m: number; d: number; v: number | null }

function daysOf(scope: SalesPaceScope, y: number, m: number, months: number): Day[] {
  const out: Day[] = [];
  for (let k = 0; k < months; k++) {
    const mm = m + k;
    const vals = getDailyActuals(scope, y, mm);
    vals.forEach((v, i) => out.push({ y, m: mm, d: i + 1, v }));
  }
  return out;
}

/** 日別の系列を月曜始まりの週にまとめる（週の値＝所属日の合計。全日 null の週は null） */
export function groupWeeks(days: Day[]): { label: string; value: number | null; keys: number[] }[] {
  const weeks: { label: string; value: number | null; keys: number[] }[] = [];
  days.forEach((x, i) => {
    const dow = new Date(x.y, x.m - 1, x.d).getDay();
    if (i === 0 || dow === 1) weeks.push({ label: `${x.m}/${x.d}`, value: null, keys: [] });
    const w = weeks[weeks.length - 1];
    w.keys.push(key(x.y, x.m, x.d));
    if (x.v !== null) w.value = (w.value ?? 0) + x.v;
  });
  return weeks;
}

/** 四半期の見出し: 年度基準（1〜3月は前の暦年の年度の第4四半期）。例「2026年度 第4四半期（2027年1〜3月・週別）」 */
export function quarterCaption(y: number, m: number): string {
  const fy = fiscalYearOf(y, m);
  const q = Math.floor(fiscalIdx(m) / 3) + 1;
  return `${fy}年度 第${q}四半期（${y}年${m}〜${m + 2}月・週別・月曜始まり）`;
}

export function getPeriodSeries(scope: SalesPaceScope, type: PeriodType, period: string): PeriodSeries {
  if (type === 'annual') {
    return { granularity: 'month', points: getSalesPaceSeries(scope), target: ANNUAL_TARGETS[scope], todayIdx: -1, caption: '年度順（4月〜3月）' };
  }
  const { y, m, months } = parseRange(type, period);
  const target = periodTarget(scope, type);
  const days = daysOf(scope, y, m, months);
  if (type === 'monthly') {
    const labels = days.map(x => `${x.m}/${x.d}`);
    return {
      granularity: 'day', target, caption: `${y}年${m}月（日別）`,
      points: buildSeries(target, labels, days.map(x => x.v)),
      todayIdx: days.findIndex(x => key(x.y, x.m, x.d) === TODAY_KEY),
    };
  }
  const weeks = groupWeeks(days);
  return {
    granularity: 'week', target, caption: quarterCaption(y, m),
    points: buildSeries(target, weeks.map(w => w.label), weeks.map(w => w.value)),
    todayIdx: weeks.findIndex(w => w.keys.includes(TODAY_KEY)),
  };
}

/** 横軸に出すラベル（狭幅で間引く。先頭・末尾・今日は必ず出す）。年間は undefined=全部 */
export function pickTicks(s: { granularity: Granularity; todayIdx: number; points: { month: string }[] }, narrow: boolean): string[] | undefined {
  if (s.granularity === 'month') return undefined;
  const n = s.points.length;
  const step = s.granularity === 'day' ? (narrow ? 5 : 2) : narrow ? 2 : 1;
  const forced = new Set([0, n - 1, ...(s.todayIdx >= 0 ? [s.todayIdx] : [])]);
  const near = (i: number) => [...forced].some(f => f !== i && Math.abs(f - i) < (step === 1 ? 1 : 2));
  const idx = s.points.map((_, i) => i).filter(i => forced.has(i) || (i % step === 0 && !near(i)));
  return idx.map(i => s.points[i].month);
}

/** 横軸の表示文字列: 日=日にちのみ / 週=「10/5」 */
export const tickText = (g: Granularity, label: string) => (g === 'day' ? label.split('/')[1] : label);

