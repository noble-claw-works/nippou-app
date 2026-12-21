// 全社ダッシュボード: チーム別 目標進捗は最下段（チーム数が増えても縦に伸びて他カードを押し下げない）
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CompanyDashboardPage } from '../pages/CompanyDashboardPage';

describe('CompanyDashboardPage の並び順', () => {
  it('チーム別 目標進捗カードがページ最後の要素で、他カードより後ろにある', () => {
    const { container } = render(<MemoryRouter><CompanyDashboardPage /></MemoryRouter>);
    const root = container.firstElementChild as HTMLElement;
    const table = screen.getByTestId('team-row-t1').closest('div.bg-white, section, div[class*="rounded"]') as HTMLElement;
    const top = Array.from(root.children).find(c => c.contains(screen.getByTestId('team-row-t1')))!;
    expect(top).toBe(root.lastElementChild);
    expect(table).toBeTruthy();
    expect(root.children.length).toBeGreaterThan(3);
  });
});
