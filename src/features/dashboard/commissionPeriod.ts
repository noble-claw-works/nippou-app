// =====================================================
// commissionPeriod.ts — 手数料 目標進捗の期間別入力（月次 / 四半期 / 年間）
// 年間は COMMISSION_DUMMY そのまま。月次は年間の確定を getConfirmedMonthly の比で按分、
// 見込（合計−確定）は 12〜3月に 40/30/20/10% で按分。12か月の合計＝年間値（最大剰余法で端数ゼロ）。
// 目標は 月=年間÷12、四半期=年間÷4。乱数なし。
// =====================================================
import type { PeriodType } from '../../utils/salesPeriod';
import { COMMISSION_DUMMY, type CommissionInput, type CommissionScope } from './commissionDummy';
import { getConfirmedMonthly } from './rankSalesDummy';
import { CLOSED_MONTHS } from './salesPaceDummy';
import { allocate, fiscalIdx, parseRange } from './periodSplit';

/** 見込の按分（12月・1月・2月・3月）。12月は 1〜20 日の確定＋残りの見込みが同居する */
const FORECAST_SHARE = [40, 30, 20, 10];
const FORECAST_START = 8; // 12月の年度index

/** 年度の月index(0=4月)ごとの { 確定, 見込 }（円・12要素）。合計は COMMISSION_DUMMY と一致 */
export function getCommissionMonthly(scope: CommissionScope): { confirmed: number; forecast: number }[] {
  const d = COMMISSION_DUMMY[scope];
  const weights = getConfirmedMonthly(scope).slice(0, CLOSED_MONTHS);
  const conf = allocate(d.confirmed, weights);
  const fc = allocate(d.total - d.confirmed, FORECAST_SHARE);
  return Array.from({ length: 12 }, (_, i) => ({
    confirmed: i < CLOSED_MONTHS ? conf[i] : 0,
    forecast: i >= FORECAST_START ? fc[i - FORECAST_START] : 0,
  }));
}

/** 期間の目標（円）= 年間目標 ÷ (1 | 4 | 12) */
export function commissionTarget(scope: CommissionScope, type: PeriodType): number {
  const annual = COMMISSION_DUMMY[scope].target;
  return type === 'monthly' ? Math.round(annual / 12) : type === 'quarterly' ? Math.round(annual / 4) : annual;
}

/** 期間 → CommissionTargetCard の入力。年間は COMMISSION_DUMMY の値そのまま */
export function getCommissionInput(scope: CommissionScope, type: PeriodType = 'annual', period = ''): CommissionInput {
  if (type === 'annual') return COMMISSION_DUMMY[scope];
  const { y, m, months } = parseRange(type, period);
  const monthly = getCommissionMonthly(scope);
  let confirmed = 0;
  let forecast = 0;
  for (let k = 0; k < months; k++) {
    // データは FY2026 のみ。それ以外の年度（暦年違い）は実績なし
    const mm = m + k;
    const fy = mm >= 4 ? y : y - 1;
    if (fy !== 2026) continue;
    confirmed += monthly[fiscalIdx(mm)].confirmed;
    forecast += monthly[fiscalIdx(mm)].forecast;
  }
  return { target: commissionTarget(scope, type), confirmed, total: confirmed + forecast };
}

export const COMMISSION_PERIOD_LABEL: Record<PeriodType, string> = {
  monthly: '月次',
  quarterly: '四半期',
  annual: '年間',
};

