// gateA8_dateClear.test.tsx — r6e2: 日付欄を空欄に戻せること（キーボード消去・「日付を消す」）
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DateInput } from '../components/common/DateInput';
import { MilestoneDateField } from '../pages/HouseholdBatchEntryPage/MilestoneDateField';

describe('r6e2: 日付の空欄化', () => {
  it('欄を離れたとき空なら、空として親へ伝える（change が来ない場合の救済）', () => {
    const onChange = vi.fn();
    render(<DateInput aria-label="LP提案日" value="2026-12-02" onChange={onChange} />);
    const input = screen.getByLabelText('LP提案日') as HTMLInputElement;
    // ブラウザが change を出さずに値だけ空になった状態を再現
    input.value = '';
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe('');
  });

  it('値が残っていれば blur では何もしない', () => {
    const onChange = vi.fn();
    render(<DateInput aria-label="LP提案日" value="2026-12-02" onChange={onChange} />);
    fireEvent.blur(screen.getByLabelText('LP提案日'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('案件詳細の日付欄に「日付を消す」が出て、押すと undefined を渡す', () => {
    const onChange = vi.fn();
    render(
      <MilestoneDateField label="LP提案日" value="2026-12-02" today="2026-12-02" showToday={false} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'LP提案日を消す' }));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it('空欄の日付欄には「日付を消す」は出ない', () => {
    render(<MilestoneDateField label="LP提案日" value={undefined} today="2026-12-02" showToday={false} onChange={() => {}} />);
    expect(screen.queryByRole('button', { name: 'LP提案日を消す' })).toBeNull();
  });
});
