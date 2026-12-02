// W6b: 顧客一覧の世帯追加フォーム — 世帯主必須（裁定④）と保存前の同名確認（裁定⑤）
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HouseholdForm } from '../components/household/HouseholdForm';
import { useAppStore } from '../store';
import {
  createHouseholdWithHead,
  HEAD_NAME_REQUIRED_MESSAGE,
  headNameLabel,
} from '../utils/createHouseholdWithHead';

const existing = { id: 'h-old', name: '田中家', type: 'individual', createdAt: '2026-11-01T00:00:00Z' };
const existingHead = { id: 'p-old', householdId: 'h-old', name: '田中 一郎', relation: 'head' };

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('W6b HouseholdForm（新規）', () => {
  beforeEach(() => {
    useAppStore.setState({ customers: [existing], persons: [existingHead], users: [] } as never);
  });

  it('世帯主が空なら保存できず、文言を出す', () => {
    const onSave = vi.fn();
    render(<HouseholdForm onSave={onSave} onCancel={() => {}} />);
    fill('世帯名', '佐藤家');
    // S4 D-1: 開いた直後は赤字を出さない
    expect(screen.queryByTestId('head-name-required')).toBeNull();
    fireEvent.blur(screen.getByLabelText('世帯主の氏名'));
    expect(screen.getByTestId('head-name-required').textContent).toBe(HEAD_NAME_REQUIRED_MESSAGE);
    const save = screen.getByRole('button', { name: '保存' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.click(save);
    expect(onSave).not.toHaveBeenCalled();
    fill('世帯主の氏名', '佐藤 花子');
    expect(screen.queryByTestId('head-name-required')).toBeNull();
    fireEvent.click(save);
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: '佐藤家' }), '佐藤 花子');
  });

  it('法人を選ぶと欄名が「代表者/世帯主の氏名」になる', () => {
    render(<HouseholdForm onSave={() => {}} onCancel={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '法人' }));
    expect(screen.getByLabelText('代表者/世帯主の氏名')).toBeTruthy();
  });

  it('同名があれば保存前に確認を出し、「戻る」では保存しない', () => {
    const onSave = vi.fn();
    render(<HouseholdForm onSave={onSave} onCancel={() => {}} />);
    fill('世帯名', '田中家');
    fill('世帯主の氏名', '田中 次郎');
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    const dlg = screen.getByTestId('same-name-confirm');
    expect(dlg.textContent).toContain('同じ名前の世帯があります');
    expect(dlg.textContent).toContain('田中 一郎');
    expect(dlg.textContent).toContain('2026/11/01');
    fireEvent.click(screen.getByRole('button', { name: '戻る' }));
    expect(screen.queryByTestId('same-name-confirm')).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('「別の世帯として登録する」で保存、「この世帯を開く」で既存を開く', () => {
    const onSave = vi.fn();
    const onOpen = vi.fn();
    render(<HouseholdForm onSave={onSave} onCancel={() => {}} onOpenExisting={onOpen} />);
    fill('世帯名', '田中家');
    fill('世帯主の氏名', '田中 次郎');
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    fireEvent.click(screen.getByRole('button', { name: '別の世帯として登録する' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'この世帯を開く' })[0]);
    expect(onOpen).toHaveBeenCalledWith('h-old');
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('同名がなければ確認なしで保存', () => {
    const onSave = vi.fn();
    render(<HouseholdForm onSave={onSave} onCancel={() => {}} />);
    fill('世帯名', '鈴木家');
    fill('世帯主の氏名', '鈴木 三郎');
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(screen.queryByTestId('same-name-confirm')).toBeNull();
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('編集時は世帯主欄も同名確認も出さない（従来どおり）', () => {
    const onSave = vi.fn();
    render(<HouseholdForm initial={{ ...existing } as never} onSave={onSave} onCancel={() => {}} />);
    expect(screen.queryByTestId('household-head-name')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(screen.queryByTestId('same-name-confirm')).toBeNull();
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

describe('W6b createHouseholdWithHead（顧客一覧からの任意項目）', () => {
  it('エリア・メモ・タグ等を世帯に渡し、世帯主を世帯員1人目に作る', () => {
    const addCustomer = vi.fn((c) => ({ ...c, id: 'h-new' }));
    const addPerson = vi.fn((_h, p) => ({ ...p, id: 'p-new' }));
    const updateCustomer = vi.fn();
    const id = createHouseholdWithHead(
      { addCustomer, addPerson, updateCustomer } as never,
      { name: '佐藤家', headName: '佐藤 花子', type: 'corporate', primaryUserId: '', area: '東京都', memo: 'm', familyMemo: 'f', tags: ['t'] },
    );
    expect(id).toBe('h-new');
    expect(addCustomer).toHaveBeenCalledWith(expect.objectContaining({ area: '東京都', memo: 'm', familyMemo: 'f', tags: ['t'] }));
    expect(addPerson).toHaveBeenCalledWith('h-new', expect.objectContaining({ name: '佐藤 花子', relation: 'head' }));
    expect(updateCustomer).toHaveBeenCalledWith('h-new', { headPersonId: 'p-new' });
    expect(headNameLabel('corporate')).toBe('代表者/世帯主の氏名');
    expect(headNameLabel('individual')).toBe('世帯主の氏名');
  });
});
