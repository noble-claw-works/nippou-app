import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SearchPage } from '../pages/SearchPage';
import { milestoneCheckWarning } from '../pages/opportunityReport/helpers';
import { useAppStore } from '../store';

describe('H3 局面到達チェックの確認', () => {
  it('到達済みの局面は確認メッセージを返す', () => {
    const msg = milestoneCheckWarning('proposal', { stage: 'proposed', milestones: { proposalDate: '2026-11-01' } } as never, '提案');
    expect(msg).toContain('到達済み');
  });
  it('現在ステージより後ろの局面は確認メッセージを返す', () => {
    expect(milestoneCheckWarning('established', { stage: 'first_consult', milestones: {} } as never, '成立')).toContain('今のステージより先');
  });
  it('未到達かつ現在以前の局面は確認不要', () => {
    expect(milestoneCheckWarning('firstConsult', { stage: 'proposed', milestones: {} } as never, '初回相談')).toBeNull();
  });
});

describe('H4 ヘッダー検索の入力値引き継ぎ', () => {
  it('?q= の値が検索ボックスに入り、日報検索と分かる表示がある', () => {
    render(<MemoryRouter initialEntries={['/search?q=田中']}><SearchPage /></MemoryRouter>);
    expect((screen.getByPlaceholderText('キーワードで検索...') as HTMLInputElement).value).toBe('田中');
    expect(screen.getByText(/日報を検索しています/)).toBeTruthy();
  });
  it('案件タブ・顧客タブで案件名/顧客名を検索できる', () => {
    const st = useAppStore.getState();
    const c = st.customers[0];
    render(<MemoryRouter initialEntries={[`/search?q=${encodeURIComponent(c.name)}`]}><SearchPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole('tab', { name: '顧客（世帯）' }));
    expect(screen.getByTestId('search-customer-results')).toBeTruthy();
    expect(screen.getAllByText(c.name).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab', { name: '案件' }));
    expect(screen.getByTestId('search-opportunity-results')).toBeTruthy();
  });
});
