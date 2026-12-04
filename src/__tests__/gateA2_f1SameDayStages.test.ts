// gateA2_f1SameDayStages.test.ts — F1: 新規案件で「初回相談＋提案」を同日に記録（伝票 013・015・016）
import { describe, it, expect } from 'vitest';
import {
  draftMilestones,
  priorStageDate,
  validateConsultDate,
  SAME_DAY_STAGES_HINT,
} from '../pages/NewOpportunityPage/newOpportunityDraft';

const base = { consultDate: '2026-05-11', milestones: {} };

describe('F1 前段の日付の既定値＝商談日', () => {
  it('初期ステージ=提案で前段が空欄 → 初回相談日=商談日・提案日=商談日', () => {
    const d = { ...base, stage: 'proposed' as const };
    expect(priorStageDate(d, 'firstConsultDate')).toBe('2026-05-11');
    const m = draftMilestones(d);
    expect(m.firstConsultDate).toBe('2026-05-11');
    expect(m.proposalDate).toBe('2026-05-11');
    expect(m.lifePlanDate).toBe('2026-05-11'); // W7: 前段は全て商談日が既定
    expect(validateConsultDate(d, '2026-12-01')).toBeNull();
  });

  it('前段に入力済みならその日付を優先', () => {
    const d = { ...base, stage: 'proposed' as const, milestones: { firstConsultDate: '2026-05-01' } };
    expect(priorStageDate(d, 'firstConsultDate')).toBe('2026-05-01');
    expect(draftMilestones(d).firstConsultDate).toBe('2026-05-01');
  });

  it('初期ステージ=初回相談なら従来どおり（既定値の補完なし）', () => {
    const d = { ...base, stage: 'first_consult' as const };
    expect(draftMilestones(d)).toEqual({ firstConsultDate: '2026-05-11' });
  });

  it('LP提案を初期ステージにした場合も初回相談日は商談日', () => {
    const d = { ...base, stage: 'lifeplan' as const };
    expect(draftMilestones(d)).toEqual({ firstConsultDate: '2026-05-11', lifePlanDate: '2026-05-11' });
  });

  it('案内文', () => {
    expect(SAME_DAY_STAGES_HINT).toContain('最後の段階を選び');
  });
});
