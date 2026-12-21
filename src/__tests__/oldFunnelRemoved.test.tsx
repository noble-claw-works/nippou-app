import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SalesDashboardPage } from '../pages/SalesDashboardPage';
import { TeamDashboardPage } from '../pages/TeamDashboardPage';

class RO { observe() {} unobserve() {} disconnect() {} }
beforeEach(() => { (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO; });

// 旧「📊 商談ファネル」カードは削除済み（見込み収益カード・商談案件のタブ件数に置き換え）
describe('旧・商談ファネルカードの削除', () => {
  it('個人ダッシュボードに「商談ファネル」が出ない', () => {
    const { container } = render(<MemoryRouter><SalesDashboardPage /></MemoryRouter>);
    expect(container.textContent).not.toContain('商談ファネル');
  });
  it('チームダッシュボードに「商談ファネル」が出ない', () => {
    const { container } = render(<MemoryRouter><TeamDashboardPage /></MemoryRouter>);
    expect(container.textContent).not.toContain('商談ファネル');
  });
});
