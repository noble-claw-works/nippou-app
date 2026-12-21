// 新規案件① 世帯リスト「自分の担当のみ」フィルタ
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { HouseholdPickPane } from '../pages/NewOpportunityPage/HouseholdPickPane';
import { useAppStore } from '../store';

const renderPane = (props = {}) =>
  render(<HouseholdPickPane selectedId="" onSelect={() => {}} onCreated={() => {}} {...props} />);
const active = () => useAppStore.getState().customers.filter(c => c.status === 'active');
const me = () => useAppStore.getState().currentUserId;
const mine = () => active().filter(c => c.primaryUserId === me());
const others = () => active().filter(c => c.primaryUserId !== me());
const rows = () => document.querySelectorAll('[data-household-id]');

afterEach(() => cleanup());
beforeEach(() => { /* seed 前提 */ });

describe('世帯リスト 自分の担当のみ', () => {
  it('前提: seed に自分担当と担当外の両方がある', () => {
    expect(mine().length).toBeGreaterThan(0);
    expect(others().length).toBeGreaterThan(0);
  });

  it('初期は ON で自分担当のみ表示', () => {
    renderPane();
    const cb = screen.getByRole('checkbox', { name: '自分の担当のみ' }) as HTMLInputElement;
    expect(cb.checked).toBe(true);
    expect(rows().length).toBe(mine().length);
  });

  it('外すと全件', () => {
    renderPane();
    fireEvent.click(screen.getByRole('checkbox', { name: '自分の担当のみ' }));
    expect(rows().length).toBe(active().length);
  });

  it('検索中は担当外もヒットし、補足が出る（チェックは ON のまま）', () => {
    renderPane();
    const o = others()[0];
    fireEvent.change(screen.getByLabelText('世帯名で検索'), { target: { value: o.name } });
    expect(document.querySelector(`[data-household-id="${o.id}"]`)).not.toBeNull();
    expect(screen.getByText('検索中は全員の担当から探します')).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: '自分の担当のみ' }) as HTMLInputElement).checked).toBe(true);
  });

  it('担当 0 件なら案内を出す', () => {
    const orig = me();
    act(() => { useAppStore.setState({ currentUserId: 'nobody-xyz' }); });
    renderPane();
    expect(screen.getByText(/担当の世帯はありません/)).toBeTruthy();
    cleanup();
    act(() => { useAppStore.setState({ currentUserId: orig }); });
  });

  it('mineFilter=false なら従来どおり（チェック無し・全件）', () => {
    renderPane({ mineFilter: false });
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(rows().length).toBe(active().length);
  });
});
