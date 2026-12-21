import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getSalesActivity, calcSalesActivity, buildStageRows, ACTIVITY_ANNUAL } from '../salesActivityDummy';
import { getCommissionInput } from '../commissionPeriod';
import { SalesActivityKpis } from '../SalesActivityKpis';
import type { CommissionScope } from '../commissionDummy';

const scopes: CommissionScope[] = ['personal', 'team', 'company'];
const periods: [Parameters<typeof getSalesActivity>[1], string][] = [
  ['annual', ''], ['quarterly', '2026-Q3'], ['monthly', '2026-12'], ['monthly', '2026-04'],
];

describe('営業活動指標', () => {
  it('成約率 = 件数 ÷ 商談数', () => {
    const a = calcSalesActivity([200, 100, 80, 60, 50, 40], 8_000_000);
    expect(a.closeRate).toBeCloseTo(20, 5);
    expect(a.avgUnit).toBe(200_000);
    expect(calcSalesActivity([0, 0, 0, 0, 0, 0], 0).closeRate).toBeNull();
    expect(calcSalesActivity([0, 0, 0, 0, 0, 0], 0).avgUnit).toBeNull();
  });
  it('ステージ進捗率 = 次ステージ ÷ このステージ、商談比', () => {
    const r = buildStageRows([200, 100, 50, 25, 20, 10]);
    expect(r[0].toNext).toBeCloseTo(50, 5);
    expect(r[2].toNext).toBeCloseTo(50, 5);
    expect(r[5].toNext).toBeNull();
    expect(r[3].ofFirst).toBeCloseTo(12.5, 5);
  });
  it.each(scopes)('%s: 件数×平均単価 ≒ 確定手数料（期間別）', scope => {
    for (const [t, p] of periods) {
      const a = getSalesActivity(scope, t, p);
      const conf = getCommissionInput(scope, t, p).confirmed;
      expect(a.confirmed).toBe(conf);
      if (a.deals > 0) expect(Math.abs(a.deals * a.avgUnit! - conf)).toBeLessThanOrEqual(a.deals / 2);
    }
  });
  it('ステージは単調減少、LP数は商談以下', () => {
    for (const s of scopes) for (const [t, p] of periods) {
      const c = getSalesActivity(s, t, p).stages.map(x => x.count);
      c.forEach((v, i) => i > 0 && expect(v).toBeLessThanOrEqual(c[i - 1]));
    }
  });
  it('年間は定義値と一致、個人 ⊂ チーム ⊂ 全社', () => {
    const [p, t, c] = scopes.map(s => getSalesActivity(s));
    expect(p.stages.map(x => x.count)).toEqual(ACTIVITY_ANNUAL.personal);
    for (const k of ['meetings', 'lifeplans', 'deals'] as const) {
      expect(p[k]).toBeLessThan(t[k]);
      expect(t[k]).toBeLessThan(c[k]);
    }
  });
  it('期間切替で値が変わる。1〜3月は実績0、12月は実績あり', () => {
    const y = getSalesActivity('team');
    const q = getSalesActivity('team', 'quarterly', '2026-Q3');
    const m = getSalesActivity('team', 'monthly', '2026-12');
    expect(q.deals).toBeLessThan(y.deals);
    expect(m.deals).toBeLessThan(q.deals + 1);
    expect(m.deals).toBeGreaterThan(0);
    const jan = getSalesActivity('team', 'monthly', '2027-01');
    expect(jan.meetings).toBe(0);
    expect(jan.closeRate).toBeNull();
    expect(getSalesActivity('team', 'quarterly', '2026-Q1').deals).toBe(0);
  });
  it('月次の合計 = 年間', () => {
    for (const s of scopes) {
      let tot = 0;
      for (let m = 4; m <= 12; m++) tot += getSalesActivity(s, 'monthly', '2026-' + String(m).padStart(2, '0')).deals;
      expect(tot).toBe(ACTIVITY_ANNUAL[s][5]);
    }
  });
  it('コンポーネントが3スコープで描画される', () => {
    for (const s of scopes) {
      const { unmount } = render(<SalesActivityKpis scope={s} />);
      expect(screen.getByTestId('activity-close-rate').textContent).toMatch(/%$/);
      expect(screen.getByTestId('activity-meetings').textContent).toContain(String(ACTIVITY_ANNUAL[s][0]).slice(0, 1));
      expect(screen.getByTestId('stage-next-first_consult').textContent).toContain('→');
      unmount();
    }
  });
});
