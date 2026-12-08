// C-4（朱雀 r12c2b S2/S3）: 時刻なしの活動が長さ0のブロック（ステージ変更など）と重ならないこと、時刻未指定の印が出ること
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { nextFreeSlot } from '../utils/activityTime';
import { BlockBar } from '../components/report/ReadOnlyTimeline/BlockBar';
import type { TimeBlock } from '../types';

afterEach(() => cleanup());

describe('C-4 時刻なしの置き場所', () => {
  it('長さ0のブロック（15:10–15:10）の後ろは 15:40 から（同じ始点に重ねない）', () => {
    expect(
      nextFreeSlot([
        { startTime: '14:00', endTime: '15:10', isActual: true },
        { startTime: '15:10', endTime: '15:10', isActual: true },
      ]),
    ).toEqual({ startTime: '15:40', endTime: '16:10' });
  });
  it('通常の長さのブロックだけなら、その終わりの直後（従来どおり）', () => {
    expect(nextFreeSlot([{ startTime: '10:00', endTime: '11:00', isActual: true }])).toEqual({
      startTime: '11:00',
      endTime: '11:30',
    });
  });
  it('予定列は数えない', () => {
    expect(nextFreeSlot([{ startTime: '15:10', endTime: '15:10', isActual: false }])).toEqual({
      startTime: '09:00',
      endTime: '09:30',
    });
  });
});

const base: TimeBlock = {
  id: 'b1', reportId: 'r1', type: 'meeting', startTime: '15:40', endTime: '16:10',
  title: '面談', memo: '', isPlanned: false, isActual: true, attachments: [],
};

describe('C-4 時刻未指定の印', () => {
  it('timeUnspecified の実績ブロックに「時刻未指定」が出る', () => {
    render(<BlockBar block={{ ...base, timeUnspecified: true }} onSelect={() => {}} />);
    expect(screen.getByTestId('time-unspecified').textContent).toBe('時刻未指定');
  });
  it('時刻ありのブロックには出ない', () => {
    render(<BlockBar block={base} onSelect={() => {}} />);
    expect(screen.queryByTestId('time-unspecified')).toBeNull();
  });
});
