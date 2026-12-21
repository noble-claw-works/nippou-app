import { describe, it, expect, vi } from 'vitest';
import { cloneElement, type ReactElement } from 'react';
import { render } from '@testing-library/react';
import { SalesPaceChart } from '../features/dashboard/SalesPaceChart';
import { CommissionTargetCard } from '../features/dashboard/CommissionTargetCard';
import {
  getPeriodSeries, getDailyActuals, groupWeeks, periodTarget, allocate, pickTicks, daysInMonth,
} from '../features/dashboard/periodSplit';
import { getCommissionInput, getCommissionMonthly, commissionTarget } from '../features/dashboard/commissionPeriod';
import { COMMISSION_DUMMY, calcCommissionSummary } from '../features/dashboard/commissionDummy';
import { ANNUAL_TARGETS, getSalesPaceSeries, calcPaceSummary } from '../features/dashboard/salesPaceDummy';
import { getConfirmedMonthly } from '../features/dashboard/rankSalesDummy';
import { fiscalPeriodsOfYear, fiscalYearOfPeriod } from '../utils/salesPeriod';

vi.mock('recharts', async importOriginal => {
  const orig = await importOriginal<typeof import('recharts')>();
  return {
    ...orig,
    ResponsiveContainer: ({ children }: { children: ReactElement }) => cloneElement(children, { width: 800, height: 320 }),
  };
});

const SCOPES = ['personal', 'team', 'company'] as const;
const sum = (a: (number | null)[]) => a.reduce<number>((x, y) => x + (y ?? 0), 0);

describe('期間別の目標', () => {
  it.each(SCOPES)('%s: 売上目標 月=年÷12・四半期=年÷4・年間=そのまま', sc => {
    expect(periodTarget(sc, 'annual')).toBe(ANNUAL_TARGETS[sc]);
    expect(periodTarget(sc, 'monthly')).toBe(Math.round(ANNUAL_TARGETS[sc] / 12));
    expect(periodTarget(sc, 'quarterly')).toBe(Math.round(ANNUAL_TARGETS[sc] / 4));
  });
  it.each(SCOPES)('%s: 手数料目標 月=年÷12・四半期=年÷4', sc => {
    const a = COMMISSION_DUMMY[sc].target;
    expect(commissionTarget(sc, 'monthly')).toBe(Math.round(a / 12));
    expect(commissionTarget(sc, 'quarterly')).toBe(Math.round(a / 4));
    expect(getCommissionInput(sc, 'monthly', '2026-11').target).toBe(Math.round(a / 12));
  });
  it('個人の月次目標は 48.7百万円÷12', () => {
    expect(periodTarget('personal', 'monthly')).toBe(Math.round(48_700_000 / 12));
  });
});

describe('按分の合計一致（日→週→月→年）', () => {
  it('allocate は合計を必ず保つ', () => {
    expect(sum(allocate(1_000_003, [3, 1, 4, 1, 5]))).toBe(1_000_003);
  });
  it.each(SCOPES)('%s: 日の合計＝月の確定値（4〜11月）', sc => {
    const conf = getConfirmedMonthly(sc);
    [4, 5, 6, 7, 8, 9, 10, 11].forEach((m, i) => {
      expect(sum(getDailyActuals(sc, 2026, m))).toBe(conf[i]);
    });
  });
  it.each(SCOPES)('%s: 12か月の日の合計＝年間の確定合計 / 12月は1〜20日に実績・21日以降なし', sc => {
    const total = [4, 5, 6, 7, 8, 9, 10, 11, 12].reduce((a, m) => a + sum(getDailyActuals(sc, 2026, m)), 0);
    expect(total).toBe(sum(getConfirmedMonthly(sc)));
    const dec = getDailyActuals(sc, 2026, 12);
    expect(dec.slice(0, 20).every(v => v !== null && v > 0)).toBe(true);
    expect(dec.slice(20).every(v => v === null)).toBe(true);
    expect(sum(dec)).toBe(getConfirmedMonthly(sc)[8]);
  });
  it.each(SCOPES)('%s: 四半期（7〜9月）の週の合計＝3か月の合計', sc => {
    const s = getPeriodSeries(sc, 'quarterly', '2026-Q3');
    const conf = getConfirmedMonthly(sc);
    expect(sum(s.points.map(p => p.monthly))).toBe(conf[3] + conf[4] + conf[5]);
    expect(s.points[s.points.length - 1].cumulative).toBe(conf[3] + conf[4] + conf[5]);
  });
  it('週は月曜始まりで全日を重複なく含む', () => {
    const days = Array.from({ length: 31 }, (_, i) => ({ y: 2026, m: 10, d: i + 1, v: 1 }));
    const w = groupWeeks(days);
    expect(w.reduce((a, x) => a + x.keys.length, 0)).toBe(31);
    expect(sum(w.map(x => x.value))).toBe(31);
  });
  it('日次・週次の累積線はペースの終点（=期間目標）で目標と比較できる', () => {
    const d = getPeriodSeries('personal', 'monthly', '2026-11');
    expect(d.points[d.points.length - 1].pace).toBeCloseTo(periodTarget('personal', 'monthly'), 6);
    const w = getPeriodSeries('team', 'quarterly', '2026-Q3');
    expect(w.points[w.points.length - 1].pace).toBeCloseTo(periodTarget('team', 'quarterly'), 6);
  });
  it('未来の日・週は実績なし（12月は21日以降 null・20日まで積み上がる）', () => {
    const d = getPeriodSeries('personal', 'monthly', '2026-12');
    expect(d.points[19].cumulative).toBe(getConfirmedMonthly('personal')[8]);
    expect(d.points[20].cumulative).toBeNull();
    expect(d.points[30].pace).toBeGreaterThan(0);
  });
  it.each(SCOPES)('%s: 四半期 1〜3月は 2027年（2026年度の第4四半期）・確定0・目標線あり', sc => {
    const q = getPeriodSeries(sc, 'quarterly', '2027-Q1');
    expect(q.caption).toContain('2026年度 第4四半期');
    expect(q.caption).toContain('2027年1〜3月');
    expect(q.points.length).toBeGreaterThanOrEqual(13);
    expect(q.points.every(p => p.cumulative === null && (p.monthly ?? 0) === 0)).toBe(true);
    expect(q.points.every(p => p.pace > 0)).toBe(true);
    expect(q.points[q.points.length - 1].pace).toBeCloseTo(periodTarget(sc, 'quarterly'), 6);
    const m = getPeriodSeries(sc, 'monthly', '2027-02');
    expect(m.points).toHaveLength(28);
    expect(m.points.every(p => p.cumulative === null && p.pace > 0)).toBe(true);
  });
  it('年度の選択肢は 2026/4〜2027/3・Q2〜翌Q1', () => {
    const ms = fiscalPeriodsOfYear(2026, 'monthly');
    expect([ms[0], ms[8], ms[9], ms[11]]).toEqual(['2026-04', '2026-12', '2027-01', '2027-03']);
    expect(fiscalPeriodsOfYear(2026, 'quarterly')).toEqual(['2026-Q2', '2026-Q3', '2026-Q4', '2027-Q1']);
    expect(fiscalYearOfPeriod('quarterly', '2027-Q1')).toBe(2026);
  });
  it.each(SCOPES)('%s: 手数料 12か月の合計＝年間値、四半期＝3か月の合計', sc => {
    const m = getCommissionMonthly(sc);
    expect(sum(m.map(x => x.confirmed))).toBe(COMMISSION_DUMMY[sc].confirmed);
    expect(sum(m.map(x => x.confirmed + x.forecast))).toBe(COMMISSION_DUMMY[sc].total);
    const q3 = getCommissionInput(sc, 'quarterly', '2026-Q3');
    expect(q3.confirmed).toBe(m[3].confirmed + m[4].confirmed + m[5].confirmed);
    const q4 = getCommissionInput(sc, 'quarterly', '2026-Q4');
    expect(q4.total).toBeGreaterThanOrEqual(q4.confirmed);
  });
});

describe('年間表示の数値不変', () => {
  it.each(SCOPES)('%s: 年間の系列・手数料入力は従来と同一', sc => {
    expect(getPeriodSeries(sc, 'annual', '2026').points).toEqual(getSalesPaceSeries(sc));
    expect(getCommissionInput(sc, 'annual', '2026')).toBe(COMMISSION_DUMMY[sc]);
  });
  it('ペース比 +3.8 / −1.9 / −6.4（12月は20日までの確定を含む）、個人の手数料達成率 114.15%', () => {
    const r = (sc: (typeof SCOPES)[number]) => Number(calcPaceSummary(getPeriodSeries(sc, 'annual', '2026').points)!.ratioPct.toFixed(1));
    expect([r('personal'), r('team'), r('company')]).toEqual([3.8, -1.9, -6.4]);
    expect(calcCommissionSummary(getCommissionInput('personal', 'annual')).achievementRate).toBeCloseTo(114.15, 1);
  });
});

describe('横軸の本数', () => {
  const countTicks = (c: HTMLElement) => c.querySelectorAll('.recharts-xAxis .recharts-cartesian-axis-tick').length;
  it('年間=12・四半期=週数・月次=日数（広幅は日を間引くが先頭・今日・末日は出る）', () => {
    const a = render(<SalesPaceChart scope="personal" />);
    expect(countTicks(a.container)).toBe(12);
    a.unmount();
    const q = getPeriodSeries('personal', 'quarterly', '2026-Q4');
    const w = render(<SalesPaceChart scope="personal" periodType="quarterly" period="2026-Q4" />);
    expect(countTicks(w.container)).toBe(q.points.length);
    expect(q.points.length).toBeGreaterThanOrEqual(13);
    expect(q.points.length).toBeLessThanOrEqual(14);
    w.unmount();
    const d = getPeriodSeries('personal', 'monthly', '2026-12');
    expect(d.points).toHaveLength(daysInMonth(2026, 12));
    const ticks = pickTicks(d, false)!;
    expect(ticks).toContain('12/1');
    expect(ticks).toContain('12/21');
    expect(ticks).toContain('12/31');
    const dr = render(<SalesPaceChart scope="personal" periodType="monthly" period="2026-12" />);
    expect(countTicks(dr.container)).toBe(ticks.length);
  });
  it('狭幅の日次ラベルは今日・末日と隣り合わない', () => {
    const d = getPeriodSeries('team', 'monthly', '2026-12');
    const idx = pickTicks(d, true)!.map(l => d.points.findIndex(p => p.month === l));
    expect(idx).toContain(0);
    expect(idx).toContain(30);
    expect(idx).toContain(20);
    for (let i = 1; i < idx.length; i++) expect(idx[i] - idx[i - 1]).toBeGreaterThanOrEqual(2);
  });
  it('月次(11月)は30本の棒、棒は日次確定売上（右軸）', () => {
    const { container } = render(<SalesPaceChart scope="team" periodType="monthly" period="2026-11" />);
    expect(container.querySelectorAll('.recharts-bar-rectangle').length).toBe(30);
    expect(container.textContent).toContain('日次確定売上（右軸）');
    expect(container.textContent).toContain('日次（百万円）');
    expect(container.textContent).toContain('最新日');
  });
});

describe('手数料カードの期間切替', () => {
  it('年間は従来表示、月次は期間ラベルが付く', () => {
    const a = render(<CommissionTargetCard scope="personal" />);
    expect(a.queryByTestId('commission-period')).toBeNull();
    a.unmount();
    const m = render(<CommissionTargetCard scope="personal" periodType="monthly" period="2026-11" />);
    expect(m.getByTestId('commission-period').textContent).toContain('2026-11');
  });
});
