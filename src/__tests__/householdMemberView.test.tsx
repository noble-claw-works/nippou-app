// 案件作成①: 世帯員の行を押すと登録内容が見え、編集→保存で表示が更新される
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { useAppStore } from '../store';
import { HouseholdMembersBlock } from '../pages/NewOpportunityPage/HouseholdMembersBlock';

const base = { createdAt: '2026-01-01', updatedAt: '2026-01-01', memo: '' };

beforeEach(() => {
  useAppStore.setState({
    persons: [
      { ...base, id: 'pv1', householdId: 'hv', name: '山田 太郎', kana: 'やまだ たろう', relation: 'head', birthDate: '1980-01-01', annualIncome: 500, smoker: true },
      { ...base, id: 'pv2', householdId: 'hv', name: '山田 花子', relation: 'spouse' },
    ] as never,
  });
});

describe('世帯員の詳細表示', () => {
  it('行クリックで登録内容、未入力は「未入力」', () => {
    render(<HouseholdMembersBlock householdId="hv" />);
    expect(screen.queryByTestId('person-detail')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /山田 太郎/ }));
    const d = screen.getByTestId('person-detail');
    expect(within(d).getByText('やまだ たろう')).toBeTruthy();
    expect(within(d).getByText('500万円')).toBeTruthy();
    expect(within(d).getByText('喫煙あり')).toBeTruthy();
    expect(within(d).getAllByText('未入力').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /山田 太郎/ }));
    expect(screen.queryByTestId('person-detail')).toBeNull();
  });

  it('行はボタン（キーボードで開ける）で aria-expanded を持つ', () => {
    render(<HouseholdMembersBlock householdId="hv" />);
    const row = screen.getByRole('button', { name: /山田 花子/ });
    expect(row.tagName).toBe('BUTTON');
    expect(row.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(row); // button は Enter/Space で click になる
    expect(row.getAttribute('aria-expanded')).toBe('true');
  });

  it('編集→保存で表示が更新される', () => {
    render(<HouseholdMembersBlock householdId="hv" />);
    fireEvent.click(screen.getByRole('button', { name: /山田 花子/ }));
    fireEvent.click(screen.getByRole('button', { name: '編集' }));
    fireEvent.change(screen.getByPlaceholderText('例: 田中 太郎'), { target: { value: '山田 華子' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(screen.getByRole('button', { name: /山田 華子/ })).toBeTruthy();
    expect(within(screen.getByTestId('person-detail')).getByText('山田 華子')).toBeTruthy();
  });
});
