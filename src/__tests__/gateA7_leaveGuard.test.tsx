// r6-2: 新規案件の入力中に、左メニュー・ブラウザの戻る でも破棄確認が出る / 世帯ペインのクラス構成
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom';
import { NewOpportunityPage } from '../pages/NewOpportunityPage';
import { HouseholdPickPane } from '../pages/NewOpportunityPage/HouseholdPickPane';
import { useAppStore } from '../store';

function renderPage() {
  const hh = useAppStore.getState().customers.find(c => c.status === 'active')!;
  render(
    <MemoryRouter initialEntries={[`/households/${hh.id}/opportunities/new`]}>
      <nav><Link to="/dashboard">ダッシュボードへ</Link></nav>
      <Routes>
        <Route path="/households/:customerId/opportunities/new" element={<NewOpportunityPage />} />
        <Route path="/dashboard" element={<div>DASH</div>} />
      </Routes>
    </MemoryRouter>,
  );
}
const titleInput = () => document.getElementById('no-title') as HTMLInputElement;

afterEach(() => cleanup());

describe('r6-2 左メニューのリンクで離れる時の確認', () => {
  it('未入力なら確認なしで移れる', () => {
    renderPage();
    fireEvent.click(screen.getByText('ダッシュボードへ'));
    expect(screen.getByText('DASH')).toBeTruthy();
  });

  it('下書きがあると確認が出て、キャンセルでページに留まる／破棄で移る', () => {
    renderPage();
    fireEvent.change(titleInput(), { target: { value: '学資の相談' } });
    fireEvent.click(screen.getByText('ダッシュボードへ'));
    expect(screen.getByText('入力を破棄しますか？')).toBeTruthy();
    expect(screen.queryByText('DASH')).toBeNull();
    const cancels = screen.getAllByRole('button', { name: 'キャンセル' });
    fireEvent.click(cancels[cancels.length - 1]);
    expect(screen.queryByText('入力を破棄しますか？')).toBeNull();
    expect(titleInput().value).toBe('学資の相談');

    fireEvent.click(screen.getByText('ダッシュボードへ'));
    fireEvent.click(screen.getByRole('button', { name: '破棄して戻る' }));
    expect(screen.getByText('DASH')).toBeTruthy();
  });

  it('ブラウザの戻る（popstate）でも確認が出て、キャンセルで留まる', async () => {
    renderPage();
    fireEvent.change(titleInput(), { target: { value: '学資の相談' } });
    await act(async () => { await new Promise(r => setTimeout(r, 300)); }); // 未保存化で履歴を1段積む
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(screen.getByText('入力を破棄しますか？')).toBeTruthy();
    const cancels = screen.getAllByRole('button', { name: 'キャンセル' });
    fireEvent.click(cancels[cancels.length - 1]);
    expect(screen.queryByText('入力を破棄しますか？')).toBeNull();
    expect(titleInput().value).toBe('学資の相談');
  });
});

describe('r6-2 ＋新規世帯フォームがペイン内でスクロールできる', () => {
  it('上側ブロックは lg:overflow-y-auto、フォームは shrink-0', () => {
    render(<HouseholdPickPane selectedId="" onSelect={() => {}} onCreated={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /新規世帯/ }));
    expect(screen.getByTestId('household-upper-block').className).toContain('lg:overflow-y-auto');
    expect(screen.getByTestId('household-new-form').className).toContain('shrink-0');
  });
});
