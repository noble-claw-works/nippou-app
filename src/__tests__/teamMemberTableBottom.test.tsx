// チームダッシュボード: メンバー別 目標進捗表は最下段（人数が増えても他カードを押し下げない）
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TeamDashboardPage } from '../pages/TeamDashboardPage';
import { useAppStore } from '../store';

describe('TeamDashboardPage の並び順', () => {
  it('メンバー別 目標進捗表がページ最後のセクションで、チーム集計より後ろにある', () => {
    useAppStore.setState({ currentRole: 'executive' });
    const { container } = render(<MemoryRouter><TeamDashboardPage /></MemoryRouter>);
    const root = container.firstElementChild as HTMLElement;
    const section = screen.getByTestId('team-member-table-section');
    expect(section).toBe(root.lastElementChild);
    expect(section.textContent).toContain('メンバー別達成率');
    const summary = screen.getByText(/チーム集計/);
    const summaryTop = Array.from(root.children).find(c => c.contains(summary))!;
    expect(summaryTop.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(root.children.length).toBeGreaterThan(3);
  });
});
