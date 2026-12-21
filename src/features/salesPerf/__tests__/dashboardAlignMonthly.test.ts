// 営業実績タブ(S1)の月次・ランク別・前年比が、ダッシュボードと同じ出どころ・同じ形であることの確認
import { describe, it, expect } from 'vitest';
import { monthlyCommissionVsBudget, stackedByConfidence, kpiSummary } from '../lib/salesPerfMetrics';
import { COMMISSION_DUMMY, calcCommissionSummary } from '../../dashboard/commissionDummy';
import { getConfirmedMonthly, getRankSalesData } from '../../dashboard/rankSalesDummy';
import { prevYearFactor } from '../lib/dashboardAlign';
import { DEFAULT_FISCAL_YEAR } from '../constants';
import type { SalesPerfFilter } from '../types';

const masters = {
  users: [{ id: 'u1', name: 'x', groupId: 'g1', role: 'general' }],
  groups: [{ id: 'g1', name: 'g', memberIds: ['u1'] }],
} as never;
const filter = (extra: Partial<SalesPerfFilter> = {}): SalesPerfFilter => ({
  line: 'both', fiscalYear: DEFAULT_FISCAL_YEAR, periodMode: 'full', confidenceScenario: 'fixed', ...extra,
});
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

const cases = [
  ['personal', 'general', {}],
  ['team', 'manager', { groupId: 'g1' }],
  ['company', 'admin', {}],
] as const;

describe.each(cases)('月次・ランク別・前年比がダッシュボードと一致（%s）', (scope, role, extra) => {
  const f = filter(extra as Partial<SalesPerfFilter>);
  const confirmed = calcCommissionSummary(COMMISSION_DUMMY[scope]).confirmed;

  it('月次確定の年間合計 = ダッシュボードの確定手数料、確定月だけ値あり', () => {
    const m = monthlyCommissionVsBudget([], [], f, masters, role, 'u1');
    expect(sum(m.map((p) => p.actual))).toBe(confirmed);
    const sales = getConfirmedMonthly(scope);
    m.forEach((p, i) => expect(p.actual > 0).toBe(sales[i] > 0));
    expect(sum(m.map((p) => p.budget))).toBeCloseTo(COMMISSION_DUMMY[scope].target, 3);
  });
  it('月次の形はダッシュボードの月次確定売上と比例する', () => {
    const m = monthlyCommissionVsBudget([], [], f, masters, role, 'u1');
    const sales = getConfirmedMonthly(scope);
    const k = confirmed / sum(sales);
    m.forEach((p, i) => expect(Math.abs(p.actual - sales[i] * k)).toBeLessThanOrEqual(1));
  });
  it('ランク別: 契約が月次確定と同じ、S〜C がダッシュボードのランク別と比例、年間契約合計が一致', () => {
    const st = stackedByConfidence([], f, masters, role, 'u1');
    const m = monthlyCommissionVsBudget([], [], f, masters, role, 'u1');
    st.forEach((p, i) => expect(p.fixed).toBe(m[i].actual));
    expect(sum(st.map((p) => p.fixed))).toBe(confirmed);
    const rank = getRankSalesData(scope);
    const k = confirmed / sum(rank.map((r) => r.contract));
    st.forEach((p, i) => {
      if (rank[i].contract === 0) return;
      for (const key of ['S', 'A', 'B', 'C'] as const) {
        expect(Math.abs(p[key] - rank[i][key] * (p.fixed / rank[i].contract))).toBeLessThanOrEqual(1);
      }
    });
    expect(k).toBeGreaterThan(0);
  });
  it('前年比: 前年は 2026 年度値の 0.85〜0.95 倍', () => {
    for (let i = 0; i < 12; i++) {
      expect(prevYearFactor(i)).toBeGreaterThanOrEqual(0.85);
      expect(prevYearFactor(i)).toBeLessThanOrEqual(0.95 + 1e-9);
    }
    const k = kpiSummary([], [], f, masters, role, 'u1');
    expect(k.yoyRate).not.toBeNull();
    expect(k.yoyRate!).toBeGreaterThan(100 / 0.95 - 0.01);
    expect(k.yoyRate!).toBeLessThan(100 / 0.85 + 0.01);
  });
});
