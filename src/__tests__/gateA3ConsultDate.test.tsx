// ゲートA再検査 N-1: 新規案件の商談日が、ステージ選択などの再描画を挟んでも作り直されず入力・変更・クリアできること
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { NewOpportunityPage } from '../pages/NewOpportunityPage';
import { useAppStore } from '../store';
import { priorStageDate, draftMilestones } from '../pages/NewOpportunityPage/newOpportunityDraft';

function renderPage() {
  const hh = useAppStore.getState().customers.find(c => c.status === 'active')!;
  render(
    <MemoryRouter initialEntries={[`/households/${hh.id}/opportunities/new`]}>
      <Routes>
        <Route path="/households/:customerId/opportunities/new" element={<NewOpportunityPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const consult = () => screen.getByTestId('no-consult-date') as HTMLInputElement;
const stageBtn = (label: string) => screen.getAllByRole('button').find(b => b.textContent?.includes(label))!;

describe('N-1 商談日の入力がステージ選択で失われない', () => {
  it('初回相談クリックの前後で同じ input のまま入力・変更・クリアできる', () => {
    renderPage();
    const before = consult();
    fireEvent.click(stageBtn('初回相談'));
    expect(consult()).toBe(before);
    fireEvent.change(consult(), { target: { value: '2026-11-20' } });
    expect(consult().value).toBe('2026-11-20');
    fireEvent.click(stageBtn('初回相談'));
    expect(consult()).toBe(before);
    expect(consult().value).toBe('2026-11-20');
    fireEvent.change(consult(), { target: { value: '2026-11-21' } });
    expect(consult().value).toBe('2026-11-21');
    fireEvent.change(consult(), { target: { value: '' } });
    expect(consult().value).toBe('');
    fireEvent.change(consult(), { target: { value: '2026-11-22' } });
    expect(consult().value).toBe('2026-11-22');
  });
});

describe('N-1 前段の初回相談日はクリアしたら既定値で戻らない', () => {
  const base = { consultDate: '2026-11-20', stage: 'lifeplan' as never };
  it('未入力なら商談日が既定、明示クリア(\'\')なら空のまま・保存値にも入らない', () => {
    expect(priorStageDate({ ...base, milestones: {} }, 'firstConsultDate')).toBe('2026-11-20');
    const cleared = { ...base, milestones: { firstConsultDate: '' } };
    expect(priorStageDate(cleared, 'firstConsultDate')).toBe('');
    expect(draftMilestones(cleared).firstConsultDate).toBeUndefined();
  });
});
