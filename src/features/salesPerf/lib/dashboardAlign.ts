// =====================================================
// dashboardAlign.ts — 営業実績タブ(S1)とダッシュボード手数料カードの数字を同じ出どころにそろえる
//   出どころ: dashboard/commissionDummy.ts の COMMISSION_DUMMY（主上提供の値・正）
//   対象: 年度全期間・契約(確定)シナリオ・保険種別すべて・個人/チーム/全社の各範囲
// =====================================================
import { COMMISSION_DUMMY, calcCommissionSummary } from '../../dashboard/commissionDummy';
import type { CommissionScope } from '../../dashboard/commissionDummy';
import { getConfirmedMonthly, getRankSalesData } from '../../dashboard/rankSalesDummy';
import type { KpiSummary, SalesPerfFilter, MonthlyPoint, ConfidenceStackPoint } from '../types';
import { fiscalMonthToCalMonth } from '../constants';

/** ダッシュボードの数字が対象とする年度（デモ当日 2026-12 の年度） */
export const DASHBOARD_FISCAL_YEAR = 2026;

type Role = 'general' | 'manager' | 'admin' | 'executive';

/** 営業実績タブの絞り込みをダッシュボードの範囲に対応づける。対応なしは null */
export function resolveDashboardScope(
  role: Role,
  filter: SalesPerfFilter,
  /** false: 期間・確度シナリオを問わない（ランク別の積上げ棒は常に通期・全確度を表示するため） */
  strict = true,
): CommissionScope | null {
  if (filter.fiscalYear !== DASHBOARD_FISCAL_YEAR) return null;
  if (strict && (filter.periodMode !== 'full' || filter.confidenceScenario !== 'fixed')) return null;
  if (filter.line !== 'both' || filter.insurer || filter.productType || filter.channel) return null;
  if (role === 'general') return 'personal';
  if (filter.ownerId) return null;
  return filter.groupId ? 'team' : 'company';
}

/** ダッシュボードと同じ値の KPI（前年比は呼び出し側で上書きしない） */
export function dashboardAlignedKpi(
  role: Role,
  filter: SalesPerfFilter,
): Pick<KpiSummary, 'annualBudget' | 'confirmedCommission' | 'progressRate' | 'budgetGap' | 'yoyRate'> | null {
  const scope = resolveDashboardScope(role, filter);
  if (!scope) return null;
  const s = calcCommissionSummary(COMMISSION_DUMMY[scope]);
  const prev = alignedPrevYearConfirmed(scope);
  return {
    yoyRate: prev > 0 ? (s.confirmed * 100) / prev : null,
    annualBudget: s.target,
    confirmedCommission: s.confirmed,
    progressRate: s.confirmedRate,
    budgetGap: s.confirmed - s.target,
  };
}

// ---- 月次・ランク別・前年比（ダッシュボードの月次確定売上・ランク別売上の形に手数料額を按分）----
// ダッシュボードの月次・ランク別は「売上」、手数料は年間値のみのため、
// 手数料の確定額（COMMISSION_DUMMY.confirmed）を月次確定売上の構成比で按分する。
// → 年間合計はダッシュボードの確定手数料と一致、月ごとの形はダッシュボードの月次確定と同じ。

/** 確定手数料の月次（12要素・円）。確定月の合計 = 確定手数料 */
export function alignedMonthlyConfirmed(scope: CommissionScope): number[] {
  const sales = getConfirmedMonthly(scope);
  const total = sales.reduce((a, b) => a + b, 0);
  const confirmed = calcCommissionSummary(COMMISSION_DUMMY[scope]).confirmed;
  let acc = 0;
  const lastIdx = sales.reduce((l, v, i) => (v > 0 ? i : l), -1);
  return sales.map((v, i) => {
    if (v === 0) return 0;
    const x = i === lastIdx ? confirmed - acc : Math.round((confirmed * v) / total);
    acc += x;
    return x;
  });
}

/** 前年（2025年度）の月次手数料。ダッシュボードに無いため 2026 年度値の 0.85〜0.95 倍で決定的に作る */
export function prevYearFactor(monthIndex: number): number {
  return 0.85 + 0.01 * ((monthIndex * 3) % 11);
}

export function alignedPrevYearConfirmed(scope: CommissionScope): number {
  return alignedMonthlyConfirmed(scope).reduce((s, v, i) => s + v * prevYearFactor(i), 0);
}

/** 月次手数料 vs 予算（ダッシュボード準拠）。予算は年間目標の月割り（ペース線と同じ） */
export function dashboardAlignedMonthly(role: Role, filter: SalesPerfFilter): MonthlyPoint[] | null {
  const scope = resolveDashboardScope(role, filter);
  if (!scope) return null;
  const actuals = alignedMonthlyConfirmed(scope);
  const monthlyBudget = COMMISSION_DUMMY[scope].target / 12;
  let cumA = 0;
  let cumB = 0;
  return actuals.map((actual, i) => {
    cumA += actual;
    cumB += monthlyBudget;
    const { year, month } = fiscalMonthToCalMonth(i + 1, filter.fiscalYear);
    return { month: i + 1, calMonth: year + '-' + String(month).padStart(2, '0'), actual, budget: monthlyBudget, cumActual: cumA, cumBudget: cumB };
  });
}

/** ランク別（契約・S〜C）の月次手数料。ダッシュボードのランク別売上の構成比で按分 */
export function dashboardAlignedStack(role: Role, filter: SalesPerfFilter): ConfidenceStackPoint[] | null {
  const scope = resolveDashboardScope(role, filter, false);
  if (!scope) return null;
  const confirmed = alignedMonthlyConfirmed(scope);
  return getRankSalesData(scope).map((r, i) => {
    const k = r.contract > 0 ? confirmed[i] / r.contract : COMMISSION_DUMMY[scope].confirmed / getConfirmedMonthly(scope).reduce((a, b) => a + b, 0);
    const { year, month } = fiscalMonthToCalMonth(i + 1, filter.fiscalYear);
    return {
      month: i + 1,
      calMonth: year + '-' + String(month).padStart(2, '0'),
      fixed: confirmed[i],
      S: Math.round(r.S * k), A: Math.round(r.A * k), B: Math.round(r.B * k), C: Math.round(r.C * k),
      D: 0,
    };
  });
}

/**
 * S2（予算・目標）用: 月次の予算（年間目標÷12）と契約／契約＋S／契約＋S＋A の実績。
 * 期間・シナリオは問わず通期の12か月分を返す（S2 の表は常に12か月表示）。
 */
export interface AlignedS2Month { budget: number; actual: number; actual_s: number; actual_s_a: number }
export function dashboardAlignedS2(role: Role, filter: SalesPerfFilter): AlignedS2Month[] | null {
  const scope = resolveDashboardScope(role, filter, false);
  const stack = dashboardAlignedStack(role, filter);
  if (!scope || !stack) return null;
  const budget = COMMISSION_DUMMY[scope].target / 12;
  return stack.map((p) => ({
    budget,
    actual: p.fixed,
    actual_s: p.fixed + p.S,
    actual_s_a: p.fixed + p.S + p.A,
  }));
}
