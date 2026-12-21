// 営業実績タブ(S1)とダッシュボード手数料カードの数字が一致することの確認
import { describe, it, expect } from 'vitest';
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

describe('営業実績タブとダッシュボードの数字の一致', () => {
  it('個人（一般社員）: 年間目標・確定手数料・進捗率が同じ', () => {
    const d = calcCommissionSummary(COMMISSION_DUMMY.personal);
    const k = kpiSummary([], [], filter(), masters, 'general', 'u1');
    expect(k.annualBudget).toBe(17_835_000);
    expect(k.confirmedCommission).toBe(20_062_515);
    expect(k.annualBudget).toBe(d.target);
    expect(k.confirmedCommission).toBe(d.confirmed);
    expect(k.progressRate).toBeCloseTo(d.confirmedRate, 6);
    expect(k.budgetGap).toBe(d.confirmed - d.target);
  });
  it('チーム・全社も同じ', () => {
    const team = calcCommissionSummary(COMMISSION_DUMMY.team);
    const kt = kpiSummary([], [], filter({ groupId: 'g1' }), masters, 'manager', 'u1');
    expect([kt.annualBudget, kt.confirmedCommission]).toEqual([team.target, team.confirmed]);
    expect(kt.progressRate).toBeCloseTo(team.confirmedRate, 6);
    const co = calcCommissionSummary(COMMISSION_DUMMY.company);
    const kc = kpiSummary([], [], filter(), masters, 'admin', 'u1');
    expect([kc.annualBudget, kc.confirmedCommission]).toEqual([co.target, co.confirmed]);
    expect(kc.progressRate).toBeCloseTo(co.confirmedRate, 6);
  });
});
