// gateA2_d3OrderWarning.test.tsx — D-3: 日付の順序警告に「どの段を直すか」と日付欄への導線
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { format } from 'date-fns';
import { getMilestoneOrderHints, stageDateFieldId } from '../utils/milestoneOrderHint';
import { StageDatesPanel } from '../components/opportunity/StageDatesPanel';
import type { Opportunity } from '../types';

const TODAY = format(new Date(), 'yyyy-MM-dd');

describe('D-3 順序警告の詳細化', () => {
  it('今日の自動記録側を要確認として先に示す', () => {
    const hints = getMilestoneOrderHints({ proposalDate: '2026-12-01', revisionDate: '2026-05-11' }, '2026-12-01');
    expect(hints).toHaveLength(1);
    const h = hints[0];
    expect(h.suspect).toBe('proposalDate');
    expect(h.fixOrder[0]).toBe('proposalDate');
    expect(h.message).toContain('12/01');
    expect(h.message).toContain('05/11');
    expect(h.message).toContain('今日の自動記録');
  });

  it('判断できないときはどちらかを直す案内', () => {
    const [h] = getMilestoneOrderHints({ firstConsultDate: '2026-06-01', proposalDate: '2026-05-01' }, '2026-12-01');
    expect(h.suspect).toBeNull();
    expect(h.fixOrder).toEqual(['firstConsultDate', 'proposalDate']);
    expect(h.message).toContain('どちらかを直してください');
  });

  it('順序が正しければ警告なし', () => {
    expect(getMilestoneOrderHints({ firstConsultDate: '2026-05-01', proposalDate: '2026-05-01' }, TODAY)).toEqual([]);
  });

  // W6: 日付欄は表示のみ。警告は出し、直す先は「元の活動」を案内する（欄へのフォーカスボタンは廃止）
  it('パネル: 逆順の警告と、元の活動を直す案内が出る', () => {
    const opp = {
      id: 'o1', householdId: 'c1', ownerId: 'u1', title: 't', stage: 'revising', status: 'open',
      milestones: { firstConsultDate: '2026-05-01', proposalDate: TODAY, revisionDate: '2026-05-11' },
      proposalProducts: [], tags: [], memo: '', createdAt: TODAY, updatedAt: TODAY,
    } as unknown as Opportunity;
    render(<StageDatesPanel opp={opp} />);
    const warn = screen.getByTestId('stage-dates-order-warning');
    expect(warn.textContent).toContain('日付の順序が逆です');
    expect(warn.textContent).toContain('元の活動');
    expect(warn.querySelectorAll('button, input').length).toBe(0);
    expect(document.getElementById(stageDateFieldId('proposalDate'))).not.toBeNull();
  });
});
