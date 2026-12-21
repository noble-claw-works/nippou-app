// =====================================================
// stripCards.ts — 達成カード列（全社など）の期間別カード生成（純関数・乱数なし）
// 年=4〜3月の12か月 / 四半期=月曜始まりの週 / 月=日（達成ペースの横軸と同じ決まり）
// 週・日の目標は月目標を periodSplit の最大剰余法で按分（合計は月目標に一致）。未来は実績0。
// =====================================================
import type { Policy, SalesTarget } from '../../types';
import { fiscalPeriodsOfYear, type PeriodType } from '../../utils/salesPeriod';
import { calcAchievement, monthlyEquivPremium } from '../../utils/salesMetrics';
import { DEMO_TODAY, allocate, dayWeights, daysInMonth, groupWeeks, parseRange } from './periodSplit';

export interface StripValue { count: number; premium: number }
export type StripUnit = 'month' | 'week' | 'day';
export interface StripCard {
  key: string;
  label: string;
  target?: StripValue;
  actual: StripValue;
  isCurrent: boolean;
  isFuture: boolean;
}
export interface StripResult { unit: StripUnit; cards: StripCard[] }
/** 'YYYY-MM' → その月の目標（未設定は undefined） */
export type MonthTargetFn = (ym: string) => StripValue | undefined;

export const STRIP_BADGE: Record<StripUnit, string> = { month: '今期', week: '今週', day: '今日' };

const key = (y: number, m: number, d: number) => y * 10000 + m * 100 + d;
const TODAY_KEY = key(DEMO_TODAY.y, DEMO_TODAY.m, DEMO_TODAY.d);
const TODAY_YM = `${DEMO_TODAY.y}-${String(DEMO_TODAY.m).padStart(2, '0')}`;
const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;
const WEEKDAY = ['日', '月', '火', '水', '木', '金', '土'];

/** 指定チーム群の月次目標を合算する（1つも目標がなければ undefined） */
export function sumTeamMonthlyTargets(targets: SalesTarget[], teamIds: string[]): MonthTargetFn {
  return (period: string) => {
    const hit = targets.filter(t => t.scope === 'team' && t.periodType === 'monthly' && t.period === period && teamIds.includes(t.ownerId));
    if (hit.length === 0) return undefined;
    return {
      count: hit.reduce((s, t) => s + t.targetPolicyCount, 0),
      premium: hit.reduce((s, t) => s + t.targetPremium, 0),
    };
  };
}

function monthCards(policies: Policy[], ownerIds: string[], monthTarget: MonthTargetFn, year: number): StripCard[] {
  return fiscalPeriodsOfYear(year, 'monthly').map(p => {
    const isFuture = p > TODAY_YM;
    const a = isFuture ? { policyCount: 0, premium: 0 } : calcAchievement(policies, ownerIds, 'monthly', p);
    return {
      key: p, label: `${Number(p.slice(5, 7))}月`, target: monthTarget(p),
      actual: { count: a.policyCount, premium: a.premium }, isCurrent: p === TODAY_YM, isFuture,
    };
  });
}

const add = (a: StripValue | undefined, b: StripValue | undefined): StripValue | undefined =>
  a || b ? { count: (a?.count ?? 0) + (b?.count ?? 0), premium: (a?.premium ?? 0) + (b?.premium ?? 0) } : undefined;

function dayCards(policies: Policy[], ownerIds: string[], monthTarget: MonthTargetFn, type: 'monthly' | 'quarterly', period: string): StripResult {
  const { y, m, months } = parseRange(type, period);
  // 日別の実績（inforce の startDate 単位）と目標（月目標の按分）
  const act = new Map<number, StripValue>();
  for (const p of policies) {
    if (p.status !== 'inforce' || !ownerIds.includes(p.ownerId)) continue;
    const [py, pm, pd] = p.startDate.slice(0, 10).split('-').map(Number);
    const k = key(py, pm, pd);
    const cur = act.get(k) ?? { count: 0, premium: 0 };
    act.set(k, { count: cur.count + 1, premium: cur.premium + monthlyEquivPremium(p) });
  }
  const tgt = new Map<number, StripValue>();
  const days: { y: number; m: number; d: number; v: null }[] = [];
  for (let i = 0; i < months; i++) {
    const mm = m + i;
    const t = monthTarget(ym(y, mm));
    const w = dayWeights(y, mm);
    const c = t ? allocate(t.count, w) : null;
    const pr = t ? allocate(t.premium, w) : null;
    for (let d = 1; d <= daysInMonth(y, mm); d++) {
      days.push({ y, m: mm, d, v: null });
      if (c && pr) tgt.set(key(y, mm, d), { count: c[d - 1], premium: pr[d - 1] });
    }
  }
  const actualOf = (keys: number[]): StripValue =>
    keys.filter(k => k <= TODAY_KEY).reduce((s, k) => add(s, act.get(k))!, { count: 0, premium: 0 });
  const targetOf = (keys: number[]) => keys.reduce<StripValue | undefined>((s, k) => add(s, tgt.get(k)), undefined);
  if (type === 'monthly') {
    return {
      unit: 'day',
      cards: days.map(x => {
        const k = key(x.y, x.m, x.d);
        return {
          key: String(k), label: `${x.m}/${x.d}(${WEEKDAY[new Date(x.y, x.m - 1, x.d).getDay()]})`,
          target: targetOf([k]), actual: actualOf([k]), isCurrent: k === TODAY_KEY, isFuture: k > TODAY_KEY,
        };
      }),
    };
  }
  return {
    unit: 'week',
    cards: groupWeeks(days).map(w => ({
      key: `w${w.keys[0]}`, label: `${w.label}〜`, target: targetOf(w.keys), actual: actualOf(w.keys),
      isCurrent: w.keys.includes(TODAY_KEY), isFuture: w.keys[0] > TODAY_KEY,
    })),
  };
}

/** periodType 省略/annual → 年度の12か月 / quarterly → 週 / monthly → 日 */
export function buildStripCards(opts: {
  policies: Policy[]; ownerIds: string[]; monthTarget: MonthTargetFn; year: number; periodType?: PeriodType; period?: string;
}): StripResult {
  const { policies, ownerIds, monthTarget, year, periodType = 'annual', period = '' } = opts;
  if (periodType === 'annual' || !period) return { unit: 'month', cards: monthCards(policies, ownerIds, monthTarget, year) };
  return dayCards(policies, ownerIds, monthTarget, periodType, period);
}
