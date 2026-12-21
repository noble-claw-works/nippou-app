import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  calcPaceSeries, calcPaceSummary, getSalesPaceSeries, getMonthlyActuals, ANNUAL_TARGETS, CLOSED_MONTHS,
  type SalesPaceScope,
} from '../features/dashboard/salesPaceDummy';
import { SalesPaceChart } from '../features/dashboard/SalesPaceChart';

class RO { observe() {} unobserve() {} disconnect() {} }
beforeEach(() => { (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO; });

const SCOPES: SalesPaceScope[] = ['personal', 'team', 'company'];

describe('calcPaceSeries', () => {
  it('ペース線は12点・4月始まり・3月=年間目標・等間隔', () => {
    const s = calcPaceSeries(1_200, Array(12).fill(100), 8);
    expect(s).toHaveLength(12);
    expect(s[0].month).toBe('4月');
    expect(s[11].month).toBe('3月');
    expect(s[0].pace).toBe(100);
    expect(s[11].pace).toBe(1_200);
  });
  it('累積は確定の累積和、12月以降は null', () => {
    const a = [1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 9];
    const s = calcPaceSeries(120, a, 8);
    expect(s[7].cumulative).toBe(36);
    expect(s[3].cumulative).toBe(10);
    for (let i = 8; i < 12; i++) {
      expect(s[i].monthly).toBeNull();
      expect(s[i].cumulative).toBeNull();
      expect(s[i].pace).toBeGreaterThan(0);
    }
  });
});

describe('scope 別の先行/遅れ', () => {
  const sum = (scope: SalesPaceScope) => calcPaceSummary(getSalesPaceSeries(scope))!;
  it('確定は8か月・最新月は11月', () => {
    expect(CLOSED_MONTHS).toBe(8);
    for (const sc of SCOPES) expect(sum(sc).month).toBe('11月');
  });
  it('個人: +5〜10% 先行', () => {
    expect(sum('personal').ratioPct).toBeGreaterThanOrEqual(5);
    expect(sum('personal').ratioPct).toBeLessThanOrEqual(10);
  });
  it('チーム: 途中で一度下回り、11月時点でわずかに上回る', () => {
    const s = getSalesPaceSeries('team');
    const below = s.filter(p => p.diff !== null && p.diff < 0);
    expect(below).toHaveLength(1);
    expect(sum('team').ahead).toBe(true);
    expect(sum('team').ratioPct).toBeLessThan(5);
  });
  it('全社: -2〜-4% 遅れ', () => {
    expect(sum('company').ahead).toBe(false);
    expect(sum('company').ratioPct).toBeLessThanOrEqual(-2);
    expect(sum('company').ratioPct).toBeGreaterThanOrEqual(-4);
  });
  it('累積=月次確定の和・目標は年間目標に一致', () => {
    for (const sc of SCOPES) {
      const s = getSalesPaceSeries(sc);
      const expected = getMonthlyActuals(sc).slice(0, 8).reduce((a, b) => a + b, 0);
      expect(s[7].cumulative).toBe(expected);
      expect(s[11].pace).toBe(ANNUAL_TARGETS[sc]);
    }
  });
});

describe('SalesPaceChart 描画', () => {
  it.each(SCOPES)('%s を描画し見出しと状態表示が出る', scope => {
    render(<SalesPaceChart scope={scope} />);
    expect(screen.getByTestId(`sales-pace-${scope}`)).toBeTruthy();
    expect(screen.getByRole('heading').textContent).toContain('売上 目標達成ペース');
    const st = screen.getByTestId('sales-pace-status');
    expect(st.textContent).toContain('11月');
    expect(st.textContent).toContain(scope === 'company' ? '遅れ' : '先行');
    expect(st.getAttribute('data-ahead')).toBe(scope === 'company' ? 'false' : 'true');
  });
});
