// 全社ダッシュボードの達成カード列（期間切替: 年=12月カード / 四半期=週 / 月=日）
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CompanyDashboardPage } from '../pages/CompanyDashboardPage';
import { useAppStore } from '../store';
import { buildStripCards, sumTeamMonthlyTargets } from '../features/dashboard/stripCards';
import { calcAchievement } from '../utils/salesMetrics';

function renderAt(qs: string) {
  return render(<MemoryRouter initialEntries={['/?' + qs]}><CompanyDashboardPage /></MemoryRouter>);
}
const state = () => useAppStore.getState();
const ownerIds = () => {
  const ids = new Set(state().teams.flatMap(t => t.memberIds));
  return state().users.filter(u => ids.has(u.id) && (u.role === 'general' || u.role === 'manager')).map(u => u.id);
};
const monthTarget = () => sumTeamMonthlyTargets(state().salesTargets, state().teams.map(t => t.id));
const build = (periodType?: 'monthly' | 'quarterly' | 'annual', period?: string) =>
  buildStripCards({ policies: state().policies, ownerIds: ownerIds(), monthTarget: monthTarget(), year: 2026, periodType, period });

describe('全社 達成カード列', () => {
  it('年=12枚・今期バッジは12月', () => {
    renderAt('year=2026&pt=annual');
    const strip = screen.getByTestId('company-strip');
    const cards = within(strip).getAllByTestId('strip-card');
    expect(cards).toHaveLength(12);
    expect(cards[0].textContent).toContain('4月');
    expect(within(strip).getAllByText('今期')).toHaveLength(1);
    expect(strip.querySelector('[data-current="true"]')!.textContent).toContain('12月');
  });

  it('四半期=週カード（今週バッジ1つ）/ 月=日カード（今日バッジ1つ）', () => {
    const q = renderAt('year=2026&pt=quarterly&period=2026-Q4');
    const weeks = within(screen.getByTestId('company-strip')).getAllByTestId('strip-card');
    expect(weeks.length).toBe(build('quarterly', '2026-Q4').cards.length);
    expect(weeks.length).toBeGreaterThanOrEqual(13);
    expect(weeks[0].textContent).toContain('10/1〜');
    expect(screen.getAllByText('今週')).toHaveLength(1);
    q.unmount();
    renderAt('year=2026&pt=monthly&period=2026-12');
    const days = within(screen.getByTestId('company-strip')).getAllByTestId('strip-card');
    expect(days).toHaveLength(31);
    expect(screen.getAllByText('今日')).toHaveLength(1);
    expect(screen.getByTestId('company-strip').querySelector('[data-current="true"]')!.textContent).toContain('12/21');
  });

  it('全社値=チーム合計（4月ほか）', () => {
    const { cards } = build('annual');
    const apr = cards[0];
    const t = state().teams.map(tm => state().salesTargets.find(s => s.scope === 'team' && s.ownerId === tm.id && s.periodType === 'monthly' && s.period === '2026-04'));
    expect(apr.target!.count).toBe(t.reduce((s, x) => s + (x?.targetPolicyCount ?? 0), 0));
    expect(apr.target!.premium).toBe(t.reduce((s, x) => s + (x?.targetPremium ?? 0), 0));
    const perTeam = state().teams.reduce((s, tm) => s + calcAchievement(state().policies, tm.memberIds.filter(id => ownerIds().includes(id)), 'monthly', '2026-04').policyCount, 0);
    expect(apr.actual.count).toBe(perTeam);
  });

  it('12月は全社の月集計と一致し、日・週の合計も月と一致。未来は実績0', () => {
    const a = calcAchievement(state().policies, ownerIds(), 'monthly', '2026-12');
    const dec = build('annual').cards[8];
    expect(dec.actual).toEqual({ count: a.policyCount, premium: a.premium });
    const days = build('monthly', '2026-12').cards;
    expect(days.reduce((s, c) => s + c.actual.count, 0)).toBe(dec.actual.count);
    expect(days.reduce((s, c) => s + c.actual.premium, 0)).toBe(dec.actual.premium);
    expect(days.reduce((s, c) => s + (c.target?.count ?? 0), 0)).toBe(dec.target!.count);
    expect(days.reduce((s, c) => s + (c.target?.premium ?? 0), 0)).toBe(dec.target!.premium);
    const weeks = build('quarterly', '2026-Q4').cards;
    expect(weeks.reduce((s, c) => s + (c.target?.count ?? 0), 0)).toBe(
      ['2026-10', '2026-11', '2026-12'].reduce((s, p) => s + (monthTarget()(p)?.count ?? 0), 0));
    const future = [...days, ...weeks, ...build('annual').cards].filter(c => c.isFuture);
    expect(future.length).toBeGreaterThan(0);
    for (const c of future) expect(c.actual).toEqual({ count: 0, premium: 0 });
  });

  it('チーム別 目標進捗は最下段のまま（期間切替でも）', () => {
    for (const pt of ['annual', 'quarterly', 'monthly']) {
      const { container, unmount } = renderAt('year=2026&pt=' + pt);
      const root = container.firstElementChild as HTMLElement;
      const top = Array.from(root.children).find(c => c.contains(screen.getByTestId('team-row-t1')))!;
      expect(top).toBe(root.lastElementChild);
      expect(root.querySelector('[data-testid="company-achievement-strip"]')).toBeTruthy();
      unmount();
    }
  });
});
