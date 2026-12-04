// r3 S3: ⑤ 提案商品フォームの「閉じる」確認 / ⑥ 報告候補の検索
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Opportunity } from '../types';
import { useAppStore } from '../store';
import { ProposalProductsPane } from '../pages/NewOpportunityPage/ProposalProductsPane';
import { ProposalProductEditModal } from '../components/opportunity/ProposalProductEditModal';
import { TodayStatusBanners } from '../pages/TodayPage/TodayStatusBanners';
import { searchOpportunities } from '../utils/unreportedOpportunities';
import { emptyProposalProduct, isProductDraftDirty } from '../components/opportunity/proposalProductMeta';

const hhId = () => useAppStore.getState().customers[0].id;

describe('r3 ⑤ 提案商品の入力中に閉じると確認を出す', () => {
  it('isProductDraftDirty: 空文字と undefined の差は未入力扱い', () => {
    expect(isProductDraftDirty(emptyProposalProduct(), { ...emptyProposalProduct(), memo: undefined })).toBe(false);
    expect(isProductDraftDirty(emptyProposalProduct(), { ...emptyProposalProduct(), productName: '学資' })).toBe(true);
  });

  it('未入力なら「閉じる」でそのまま閉じる', () => {
    render(<ProposalProductsPane householdId={hhId()} products={[]} onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '追加' }));
    fireEvent.click(screen.getByRole('button', { name: /閉じる/ }));
    expect(screen.queryByText('入力を破棄しますか？')).toBeNull();
    expect(screen.queryByPlaceholderText('例: 収入保障保険')).toBeNull();
  });

  it('入力中の「閉じる」「キャンセル」「Esc」は確認を出し、破棄を選ぶと閉じる', () => {
    render(<ProposalProductsPane householdId={hhId()} products={[]} onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '追加' }));
    const input = screen.getByPlaceholderText('例: 収入保障保険');
    fireEvent.change(input, { target: { value: '学資保険' } });

    fireEvent.click(screen.getByRole('button', { name: /閉じる/ }));
    expect(screen.getByText('入力を破棄しますか？')).toBeTruthy();
    // 確認ダイアログの「キャンセル」（ペイン末尾に描画されるので最後のもの）
    const cancels = screen.getAllByRole('button', { name: 'キャンセル' });
    fireEvent.click(cancels[cancels.length - 1]);
    expect(screen.queryByText('入力を破棄しますか？')).toBeNull();
    // 確認を取り消した後も入力は残っている
    expect((screen.getByPlaceholderText('例: 収入保障保険') as HTMLInputElement).value).toBe('学資保険');

    fireEvent.keyDown(screen.getByPlaceholderText('例: 収入保障保険'), { key: 'Escape' });
    expect(screen.getByText('入力を破棄しますか？')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '破棄して閉じる' }));
    expect(screen.queryByPlaceholderText('例: 収入保障保険')).toBeNull();
  });

  it('詳細画面のモーダル: 入力中の × と背景クリックは確認を出す', () => {
    const onClose = vi.fn();
    const { container } = render(
      <ProposalProductEditModal opportunityId="x" householdId={hhId()} onClose={onClose} onSave={() => {}} />,
    );
    fireEvent.change(screen.getByPlaceholderText('例: 収入保障保険'), { target: { value: '学資' } });
    fireEvent.click(screen.getByRole('button', { name: '閉じる' }));
    expect(screen.getByText('入力を破棄しますか？')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '破棄して閉じる' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    // 背景クリック
    fireEvent.click(container.firstChild as Element);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('詳細画面のモーダル: 未入力なら × で即閉じる', () => {
    const onClose = vi.fn();
    render(<ProposalProductEditModal opportunityId="x" householdId={hhId()} onClose={onClose} onSave={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '閉じる' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('入力を破棄しますか？')).toBeNull();
  });
});

const mk = (id: string, title: string, householdId: string, extra: Partial<Opportunity> = {}) =>
  ({ id, title, householdId, ...extra }) as unknown as Opportunity;

describe('r3 ⑥ 報告候補の検索', () => {
  const ctx = {
    customers: [{ id: 'h1', name: '古山家' }, { id: 'h2', name: '鈴木家' }],
    persons: [{ id: 'p1', householdId: 'h1', name: '古山 太郎', kana: 'ふるやま たろう' }],
  };
  const list = [
    mk('o1', '見直し相談', 'h1'),
    mk('o2', '新規提案', 'h2', { productCategories: ['savings'] } as Partial<Opportunity>),
    mk('o3', '法人案件', 'h2', { proposalProducts: [{ id: 'pp', productCategory: 'life', productName: '学資保険プラン', insurer: 'A生命', insuredPersonId: '', monthlyPremium: 0 }] } as Partial<Opportunity>),
  ];
  it('世帯名・顧客名・商品名で引ける', () => {
    expect(searchOpportunities(list, '古山', ctx).map(o => o.id)).toEqual(['o1']);
    expect(searchOpportunities(list, 'たろう', ctx).map(o => o.id)).toEqual(['o1']);
    expect(searchOpportunities(list, '学資', ctx).map(o => o.id)).toContain('o3');
    expect(searchOpportunities(list, '該当しない語', ctx)).toEqual([]);
  });

  it('入力中に絞り込み、0件なら「該当なし」を出す', () => {
    const opps = [
      mk('a', '佐藤家 医療見直し', 'none'), mk('b', '田中家 がん保険', 'none'),
      mk('c', '高橋家 年金相談', 'none'), mk('d', '鈴木家 学資保険 検討', 'none'),
    ];
    render(
      <MemoryRouter>
        <TodayStatusBanners report={null} unreportedOpps={opps} onShowSubmit={() => {}} onWithdraw={() => {}} />
      </MemoryRouter>,
    );
    const box = screen.getByLabelText('報告する案件を検索');
    fireEvent.change(box, { target: { value: '学資' } });
    expect(screen.getByText(/鈴木家 学資保険 検討/)).toBeTruthy();
    expect(screen.queryByText(/佐藤家 医療見直し/)).toBeNull();
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(screen.queryByText(/田中家 がん保険/)).toBeNull();
    fireEvent.change(box, { target: { value: 'zzz' } });
    expect(screen.getByText('該当なし')).toBeTruthy();
    fireEvent.change(box, { target: { value: '' } });
    expect(screen.getByText(/佐藤家 医療見直し/)).toBeTruthy();
    expect(screen.queryByText(/鈴木家 学資保険 検討/)).toBeNull();
  });
});
