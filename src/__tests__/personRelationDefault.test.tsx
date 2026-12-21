// 世帯員追加: 世帯主がいる世帯では続柄の初期値を空欄にする
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PersonEditModal } from '../components/household/PersonEditModal';

const relationSelect = () => screen.getByLabelText('続柄') as HTMLSelectElement;
const typeName = () =>
  fireEvent.change(screen.getByPlaceholderText('例: 田中 太郎'), { target: { value: '山田 花子' } });

describe('PersonEditModal 続柄の初期値', () => {
  it('世帯主がいる世帯では続柄が空', () => {
    render(<PersonEditModal open onClose={vi.fn()} onSave={vi.fn()} householdHasHead />);
    expect(relationSelect().value).toBe('');
  });

  it('世帯主がいない世帯では世帯主が初期値', () => {
    const onSave = vi.fn();
    render(<PersonEditModal open onClose={vi.fn()} onSave={onSave} householdHasHead={false} />);
    expect(relationSelect().value).toBe('head');
    typeName();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ relation: 'head' }));
  });

  it('空のままでは保存できず、選べば保存できる', () => {
    const onSave = vi.fn();
    render(<PersonEditModal open onClose={vi.fn()} onSave={onSave} householdHasHead />);
    typeName();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getAllByText('続柄を選んでください').length).toBeGreaterThan(0);
    fireEvent.change(relationSelect(), { target: { value: 'spouse' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ relation: 'spouse' }));
  });

  it('編集では保存値を出す（世帯主がいても変えない）', () => {
    render(<PersonEditModal open onClose={vi.fn()} onSave={vi.fn()} householdHasHead initial={{ name: 'A', relation: 'head' }} />);
    expect(relationSelect().value).toBe('head');
  });
});
