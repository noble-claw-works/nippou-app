import { describe, it, expect, beforeEach, vi } from 'vitest';
import { cloneElement, type ReactElement } from 'react';
import { render, screen } from '@testing-library/react';
import {
  calcPaceSeries, calcPaceSummary, getSalesPaceSeries, getMonthlyActuals, ANNUAL_TARGETS, CLOSED_MONTHS,
  type SalesPaceScope,
} from '../features/dashboard/salesPaceDummy';
import {
  SalesPaceChart, BAR_AXIS_ID, LINE_AXIS_ID, BAR_AXIS_HEADROOM, COLOR_BAR, COLOR_CUM,
} from '../features/dashboard/SalesPaceChart';

// jsdom では ResponsiveContainer の幅が 0 になるため、固定サイズで描画させる
vi.mock('recharts', async importOriginal => {
  const orig = await importOriginal<typeof import('recharts')>();
  return {
    ...orig,
    ResponsiveContainer: ({ children }: { children: ReactElement }) => cloneElement(children, { width: 800, height: 320 }),
  };
});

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

describe('2軸化（棒=右軸・折れ線=左軸）', () => {
  it('軸ID は別・上限倍率は 2.5〜3 倍', () => {
    expect(BAR_AXIS_ID).not.toBe(LINE_AXIS_ID);
    expect(BAR_AXIS_HEADROOM).toBeGreaterThanOrEqual(2.5);
    expect(BAR_AXIS_HEADROOM).toBeLessThanOrEqual(3);
    expect(COLOR_BAR).not.toBe(COLOR_CUM);
  });
  it.each(SCOPES)('%s: Y 軸が左右2本・ラベルと凡例が軸を明記し、棒は右軸スケール', scope => {
    const { container } = render(<SalesPaceChart scope={scope} />);
    expect(container.querySelectorAll('.recharts-yAxis')).toHaveLength(2);
    // 棒は右軸: 上限が月次最大の約2.8倍なので、棒の高さはプロット高（約260px）の半分以下
    const heights = Array.from(container.querySelectorAll('.recharts-bar-rectangle path')).map(p => Number(p.getAttribute('height')));
    expect(Math.max(...heights)).toBeLessThan(320 * 0.5);
    const text = container.textContent ?? '';
    expect(text).toContain('累積（百万円）');
    expect(text).toContain('月次（百万円）');
    expect(text).toContain('月次確定売上（右軸）');
    expect(text).toContain('累積確定売上（左軸）');
    expect(text).toContain('目標ペース（累積）');
    expect(container.querySelectorAll('.recharts-bar-rectangle').length).toBe(8);
  });
  it('最新月（11月）の点を強調し値ラベルを出す', () => {
    const { container } = render(<SalesPaceChart scope="personal" />);
    const last = container.querySelector('[data-testid="sales-pace-last-point"]');
    expect(last).toBeTruthy();
    expect(last!.textContent).toMatch(/^\d+\.\d百万円$/);
  });
});

describe('数値の不変', () => {
  it('ペース比は 個人+7.5% / チーム+2.1% / 全社−3.1%', () => {
    const r = (sc: SalesPaceScope) => Number(calcPaceSummary(getSalesPaceSeries(sc))!.ratioPct.toFixed(1));
    expect(r('personal')).toBe(7.5);
    expect(r('team')).toBe(2.1);
    expect(r('company')).toBe(-3.1);
  });
  it('個人の 11月累積は 34.9百万円・目標は 48.7百万円', () => {
    const s = getSalesPaceSeries('personal');
    expect((s[7].cumulative! / 1_000_000).toFixed(1)).toBe('34.9');
    expect(ANNUAL_TARGETS.personal).toBe(48_700_000);
  });
});
