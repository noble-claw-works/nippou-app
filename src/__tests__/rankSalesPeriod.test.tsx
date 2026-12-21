import { describe, it, expect, vi } from 'vitest';
import { cloneElement, type ReactElement } from 'react';
import { render } from '@testing-library/react';
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { getRankPeriodSeries } from '../features/dashboard/rankPeriod';
import { getPeriodSeries } from '../features/dashboard/periodSplit';
import { getRankSalesData, getConfirmedMonthly, isForecastMonthIndex, RANKS, CONTRACT, STACK_ORDER } from '../features/dashboard/rankSalesDummy';
import { COLOR_BAR } from '../features/dashboard/SalesPaceChart';

vi.mock('recharts', async importOriginal => {
  const orig = await importOriginal<typeof import('recharts')>();
  return {
    ...orig,
    ResponsiveContainer: ({ children }: { children: ReactElement }) => cloneElement(children, { width: 800, height: 300 }),
  };
});

const SCOPES = ['personal', 'team', 'company'] as const;
const sum = (a: (number | null)[]) => a.reduce<number>((x, y) => x + (y ?? 0), 0);
const barCount = (c: HTMLElement) => c.querySelectorAll('.recharts-bar')[0]?.querySelectorAll('.recharts-bar-rectangle').length ?? 0;

describe('ランク別グラフの期間切替', () => {
  it.each(SCOPES)('%s: 年間は従来データそのまま（12本・12月以降が見込み）', sc => {
    const s = getRankPeriodSeries(sc, 'annual', '2026');
    expect(s.rows).toEqual(getRankSalesData(sc));
    expect(s.forecast).toEqual(s.rows.map((_, i) => isForecastMonthIndex(i)));
  });
  it.each(SCOPES)('%s: 日（11月）の契約＝達成ペースの日次確定、週（Q3）の契約＝週次確定', sc => {
    const d = getRankPeriodSeries(sc, 'monthly', '2026-11');
    const pd = getPeriodSeries(sc, 'monthly', '2026-11');
    expect(d.rows.map(r => r.contract)).toEqual(pd.points.map(p => p.monthly));
    const w = getRankPeriodSeries(sc, 'quarterly', '2026-Q3');
    const pw = getPeriodSeries(sc, 'quarterly', '2026-Q3');
    expect(w.rows.map(r => r.contract)).toEqual(pw.points.map(p => p.monthly));
    expect(w.rows.map(r => r.month)).toEqual(pw.points.map(p => p.month));
  });
  it.each(SCOPES)('%s: 日の合計＝月の値（契約・S〜C）、週の合計＝3か月の値', sc => {
    const m = getRankSalesData(sc)[7]; // 11月
    const d = getRankPeriodSeries(sc, 'monthly', '2026-11').rows;
    for (const k of ['contract', 'S', 'A', 'B', 'C'] as const) expect(sum(d.map(r => r[k]))).toBe(m[k]);
    const conf = getConfirmedMonthly(sc);
    const q = getRankPeriodSeries(sc, 'quarterly', '2026-Q3').rows;
    expect(sum(q.map(r => r.contract))).toBe(conf[3] + conf[4] + conf[5]);
    const mm = getRankSalesData(sc);
    expect(sum(q.map(r => r.S))).toBe(mm[3].S + mm[4].S + mm[5].S);
  });
  it.each(SCOPES)('%s: 12月は1〜20日に契約・21日以降は0（見込みのみ）。日合計＝月値・週合計＝月値', sc => {
    const d = getRankPeriodSeries(sc, 'monthly', '2026-12');
    const m = getRankSalesData(sc)[8];
    expect(d.rows).toHaveLength(31);
    expect(d.rows.slice(0, 20).every(r => r.contract > 0 && r.uncontracted === 0)).toBe(true);
    expect(d.rows.slice(20).every(r => r.contract === 0 && r.total === r.uncontracted)).toBe(true);
    expect(d.forecast).toEqual(d.rows.map(r => r.contract === 0));
    for (const k of ['contract', 'S', 'A', 'B', 'C'] as const) expect(sum(d.rows.map(r => r[k]))).toBe(m[k]);
    expect(sum(d.rows.map(r => r.contract))).toBe(getConfirmedMonthly(sc)[8]);
    const q = getRankPeriodSeries(sc, 'quarterly', '2026-Q4').rows;
    const mm = getRankSalesData(sc);
    expect(sum(q.map(r => r.contract))).toBe(mm[6].contract + mm[7].contract + mm[8].contract);
  });
  it.each(SCOPES)('%s: 四半期 1〜3月は 2027年（2026年度Q4）。契約0・見込みのみ・空にならない', sc => {
    const q = getRankPeriodSeries(sc, 'quarterly', '2027-Q1');
    expect(q.rows.length).toBeGreaterThanOrEqual(13);
    expect(q.rows.every(r => r.contract === 0)).toBe(true);
    expect(sum(q.rows.map(r => r.total))).toBe([9, 10, 11].reduce((a, i) => a + getRankSalesData(sc)[i].total, 0));
    expect(q.forecast.every(Boolean)).toBe(true);
    const m = getRankPeriodSeries(sc, 'monthly', '2027-02');
    expect(m.rows).toHaveLength(28);
    expect(sum(m.rows.map(r => r.total))).toBe(getRankSalesData(sc)[10].total);
    expect(getRankPeriodSeries(sc, 'quarterly', '2026-Q1').rows.every(r => r.total === 0)).toBe(true);
  });
  it('描画本数: 年間12・四半期（Q4）14週（契約は12週）・月次（11月）30日', () => {
    const a = render(<RankSalesStackedBar scope="personal" />);
    expect(barCount(a.container)).toBe(12);
    a.unmount();
    const q = render(<RankSalesStackedBar scope="team" periodType="quarterly" period="2026-Q4" />);
    // recharts は高さ0の棒を描かない。契約の棒は契約>0の週（12月21日以降の見込み週を除く）
    const qRows = getRankPeriodSeries('team', 'quarterly', '2026-Q4').rows;
    expect(qRows).toHaveLength(14);
    expect(barCount(q.container)).toBe(qRows.filter(r => r.contract > 0).length);
    expect(q.container.textContent).toContain('契約');
    q.unmount();
    const m = render(<RankSalesStackedBar scope="company" periodType="monthly" period="2026-11" />);
    expect(barCount(m.container)).toBe(30);
  });
});

const lum = (hex: string) => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

describe('ランク別グラフの配色', () => {
  it('契約は達成ペースの月次確定の棒と同じ色（#7c3aed）で、黒系ではない', () => {
    expect(CONTRACT.color).toBe(COLOR_BAR);
    expect(CONTRACT.color).toBe('#7c3aed');
  });
  it('S/A/B/C/契約は白地 3:1 以上', () => {
    [...RANKS, CONTRACT].forEach(r => expect(ratio('#ffffff', r.color)).toBeGreaterThanOrEqual(3));
  });
  it('積み上げで隣り合う区分は 1.3:1 以上の明度差（かつ別色）', () => {
    for (let i = 1; i < STACK_ORDER.length; i++) {
      expect(STACK_ORDER[i].color).not.toBe(STACK_ORDER[i - 1].color);
      expect(ratio(STACK_ORDER[i].color, STACK_ORDER[i - 1].color)).toBeGreaterThanOrEqual(1.3);
    }
  });
  it('S/A/B/C は互いに別色（D 区分は無い）', () => {
    expect(new Set(RANKS.map(r => r.color)).size).toBe(4);
    expect(RANKS.map(r => r.key)).toEqual(['S', 'A', 'B', 'C']);
  });
});
