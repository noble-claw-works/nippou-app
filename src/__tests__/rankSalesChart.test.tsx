import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { getRankSalesData, RANKS } from '../features/dashboard/rankSalesDummy';
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { useAppStore } from '../store';
import { DashboardPage } from '../pages/DashboardPage';

vi.mock('../pages/SalesDashboardPage', () => ({ SalesDashboardPage: () => <div>PERSONAL</div> }));
vi.mock('../pages/TeamDashboardPage', () => ({ TeamDashboardPage: () => <div>TEAM</div> }));

class RO { observe() {} unobserve() {} disconnect() {} }
beforeEach(() => { (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO; });

const sum = (s: 'personal' | 'team' | 'company') =>
  getRankSalesData(s).reduce((a, m) => a + m.total, 0);

describe('rankSalesDummy', () => {
  it('12か月・4月始まり3月終わり・4ランク', () => {
    const d = getRankSalesData('personal');
    expect(d).toHaveLength(12);
    expect(d[0].month).toBe('4月');
    expect(d[11].month).toBe('3月');
    expect(RANKS.map(r => r.key)).toEqual(['S', 'A', 'B', 'C']);
  });
  it('契約+ランク合計=月合計、個人は200〜700万円', () => {
    for (const m of getRankSalesData('personal')) {
      expect(m.contract + m.S + m.A + m.B + m.C).toBe(m.total);
      expect(m.total).toBeGreaterThanOrEqual(2_000_000);
      expect(m.total).toBeLessThanOrEqual(7_000_000);
    }
  });
  it('個人 < チーム < 全社', () => {
    expect(sum('personal')).toBeLessThan(sum('team'));
    expect(sum('team')).toBeLessThan(sum('company'));
  });
});

describe('RankSalesStackedBar', () => {
  it('見出しが描画される', () => {
    render(<RankSalesStackedBar scope="company" />);
    expect(screen.getByText('ランク別 月次売上（全社）')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'ランク別 月次売上（全社）' })).toBeInTheDocument();
  });
});

describe('DashboardPage 全社タブ', () => {
  const renderAt = (role: 'general' | 'manager', url: string) => {
    useAppStore.setState({ currentRole: role });
    render(<MemoryRouter initialEntries={[url]}><DashboardPage /></MemoryRouter>);
  };
  it('manager は全社タブが出て ?tab=company で全社グラフ', () => {
    renderAt('manager', '/?tab=company');
    expect(screen.getByRole('button', { name: '全社' })).toBeInTheDocument();
    expect(screen.getByText('ランク別 月次売上（全社）')).toBeInTheDocument();
  });
  it('general は全社タブなし・?tab=company でも個人', () => {
    renderAt('general', '/?tab=company');
    expect(screen.queryByRole('button', { name: '全社' })).toBeNull();
    expect(screen.getByText('PERSONAL')).toBeInTheDocument();
  });
});
