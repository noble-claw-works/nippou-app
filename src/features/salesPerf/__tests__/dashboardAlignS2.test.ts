// S2（予算・目標）の予算積上げ・年間予算がダッシュボードの目標・S1 と一致することの確認
import { describe, it, expect } from 'vitest';
import { budgetTable, cumulativeBudgetVsActual } from '../lib/salesPerfMetrics';
import { kpiSummary } from '../lib/salesPerfMetrics';
import { COMMISSION_DUMMY, calcCommissionSummary } from '../../dashboard/commissionDummy';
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

describe.each([
  ['personal', 'general', {}],
  ['team', 'manager', { groupId: 'g1' }],
  ['company', 'admin', {}],
] as const)('S2 予算がダッシュボード目標と一致（%s）', (scope, role, extra) => {
  const f = filter(extra as Partial<SalesPerfFilter>);
  const target = COMMISSION_DUMMY[scope].target;
  const confirmed = calcCommissionSummary(COMMISSION_DUMMY[scope]).confirmed;

  it('予算表: 月割り＝年÷12、合計＝目標＝S1 の年間予算、確定合計＝確定手数料', () => {
    const rows = budgetTable([], [], f, masters, role, 'u1');
    rows.forEach((r) => expect(r.budget).toBeCloseTo(target / 12, 3));
    expect(sum(rows.map((r) => r.budget))).toBeCloseTo(target, 3);
    expect(rows[11].cumBudget).toBeCloseTo(target, 3);
    expect(sum(rows.map((r) => r.actual))).toBe(confirmed);
    expect(sum(rows.map((r) => r.budget))).toBeCloseTo(kpiSummary([], [], f, masters, role, 'u1').annualBudget, 3);
  });
  it('累計コンボ: 累計予算の最終月＝目標、確定累計の最終月＝確定手数料', () => {
    const pts = cumulativeBudgetVsActual([], [], f, masters, role, 'u1');
    expect(pts[11].cumBudget).toBeCloseTo(target, 3);
    expect(pts[11].cumActual).toBe(confirmed);
  });
});
