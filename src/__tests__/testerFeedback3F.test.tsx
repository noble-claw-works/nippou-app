import { describe, it, expect, beforeEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { OverviewTab } from '../pages/OpportunityDetailPage/OverviewTab';
import { issuedPoliciesTabLabel } from '../pages/OpportunityDetailPage/constants';
import { toggleTargetPerson } from '../pages/NewOpportunityPage/newOpportunityDraft';
import { installNumberInputWheelGuard } from '../components/common/numberInputWheelGuard';
import { useAppStore } from '../store';
import type { Opportunity } from '../types';

const persons = [
  { id: 'h', name: '田中家', relation: 'head' },
  { id: 'a', name: '田中太郎', relation: 'spouse' },
  { id: 'b', name: '田中花子', relation: 'child' },
];

describe('F1 対象者チップ: プレースホルダー自動解除', () => {
  it('世帯名プレースホルダー選択中に個別世帯員を選ぶと自動解除される', () => {
    expect(toggleTargetPerson(['h'], 'a', persons, '田中家')).toEqual(['a']);
  });
  it('個別選択を複数行える', () => {
    expect(toggleTargetPerson(['a'], 'b', persons, '田中家')).toEqual(['a', 'b']);
  });
  it('プレースホルダーを選ぶと個別選択が外れる', () => {
    expect(toggleTargetPerson(['a'], 'h', persons, '田中家')).toEqual(['h']);
  });
  it('選択済みを再押下で解除できる', () => {
    expect(toggleTargetPerson(['a', 'b'], 'a', persons, '田中家')).toEqual(['b']);
  });
});

describe('F3 メモ編集: 全選択→上書きでも重複しない', () => {
  beforeEach(() => {
    useAppStore.setState({ salesChannels: [] } as never);
  });
  it('連続した change でも最新値のみが入る', () => {
    const opp = { ...((useAppStore.getState().opportunities ?? [])[0] as Opportunity), id: 'o', memo: 'old memo' } as Opportunity;
    function Host() {
      const [draft, setDraft] = useState<Record<string, string>>({ memo: 'old memo' });
      return (
        <OverviewTab
          opp={opp}
          editingFields
          fieldDraft={draft}
          onToggleEdit={() => {}}
          onSaveFields={() => {}}
          onFieldDraftChange={patch => setDraft(prev => ({ ...prev, ...patch }))}
          onUpdateOpportunity={() => {}}
        />
      );
    }
    render(<Host />);
    const ta = screen.getByDisplayValue('old memo') as HTMLTextAreaElement;
    fireEvent.change(ta, { target: { value: 'n' } });
    fireEvent.change(ta, { target: { value: 'ne' } });
    fireEvent.change(ta, { target: { value: 'new' } });
    expect(ta.value).toBe('new');
  });
});

describe('F4 number input ホイール誤操作防止', () => {
  it('フォーカス中の number input はホイールで blur される', () => {
    const off = installNumberInputWheelGuard();
    const input = document.createElement('input');
    input.type = 'number';
    document.body.appendChild(input);
    input.focus();
    expect(document.activeElement).toBe(input);
    input.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 100 }));
    expect(document.activeElement).not.toBe(input);
    off();
    input.remove();
  });
  it('text input は影響を受けない', () => {
    const off = installNumberInputWheelGuard();
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 100 }));
    expect(document.activeElement).toBe(input);
    off();
    input.remove();
  });
});

describe('F5 成約契約タブ名', () => {
  it('提案中がある時は件数を併記', () => {
    expect(issuedPoliciesTabLabel(0, 2)).toBe('📜 成約契約 (0) ／ 提案中 2件');
  });
  it('提案中が無ければ成約契約のみ', () => {
    expect(issuedPoliciesTabLabel(1, 0)).toBe('📜 成約契約 (1)');
  });
});
