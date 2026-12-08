// W4（朱雀 r12v S3）: 世帯未選択で「作成する」を押すと、最初の不足欄（世帯の検索欄）へフォーカスが移る
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { NewOpportunityPage } from '../pages/NewOpportunityPage';

afterEach(() => cleanup());

describe('W4 世帯未選択で作成する', () => {
  it('世帯の検索欄にフォーカスが移る（BODY のままにしない）', () => {
    render(
      <MemoryRouter initialEntries={['/opportunities/new']}>
        <Routes>
          <Route path="/opportunities/new" element={<NewOpportunityPage />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: '作成する' }));
    const el = document.activeElement as HTMLElement | null;
    expect(el?.id).toBe('no-household');
    expect(el?.getAttribute('aria-label')).toBe('世帯名で検索');
  });
});
