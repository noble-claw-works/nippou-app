// 朱雀 r14b D-1: 早朝(JST 0〜8時台)でも ConsultTab の残日数が一覧と同じになること
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConsultTab } from '../pages/RenewalDetailPage/ConsultTab';
import { daysFromToday } from '../utils/renewalDays';
import type { RenewalCase } from '../types';

const rc = {
  id: 'rc-d1',
  maturityDate: '2027-01-30',
  survey: { consult: {} },
} as unknown as RenewalCase;

describe('ConsultTab 満期日までの日数（早朝）', () => {
  afterEach(() => vi.useRealTimers());

  it('2026-12-21 05:30 JST に 40日（一覧と同じ）。41日にならない', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T05:30:00+09:00'));
    const listDays = daysFromToday(rc.maturityDate, '2026-12-21');
    expect(listDays).toBe(40);
    render(<ConsultTab rc={rc} onSurveyChange={() => {}} />);
    const label = screen.getByText('満期日までの日数');
    const box = label.parentElement as HTMLElement;
    expect(box.textContent).toContain('40日');
    expect(box.textContent).not.toContain('41日');
  });
});
