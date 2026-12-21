// 世帯員の登録・編集画面から「契約者」チェックボックスを外した（既存データの isContractor は保持）
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PersonInlineAddForm } from '../components/household/PersonInlineAddForm';
import { PersonEditModal } from '../components/household/PersonEditModal';
import { useAppStore } from '../store';

describe('世帯員フォームに契約者チェックボックスが無い', () => {
  beforeEach(() => {
    useAppStore.setState({ customers: [], persons: [] } as never);
  });

  it('PersonInlineAddForm: 契約者チェックボックスが出ず、追加しても isContractor を持たない', () => {
    render(<PersonInlineAddForm householdId="h1" onDone={vi.fn()} />);
    expect(screen.queryByLabelText('契約者')).toBeNull();
    expect(screen.queryByText('契約者')).toBeNull();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '山田 花子' } });
    fireEvent.click(screen.getByRole('button', { name: /追加/ }));
    const added = useAppStore.getState().persons.find(p => p.name === '山田 花子');
    expect(added).toBeTruthy();
    expect((added as { isContractor?: boolean }).isContractor).toBeUndefined();
  });

  it('PersonEditModal: 契約者チェックボックスが出ず、既存の isContractor は保存時に保持される', () => {
    const onSave = vi.fn();
    render(<PersonEditModal open onClose={vi.fn()} onSave={onSave} initial={{ name: '山田 太郎', relation: 'head', isContractor: true }} />);
    expect(screen.queryByText(/契約者/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /保存|追加|登録/ }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ isContractor: true }));
  });
});
