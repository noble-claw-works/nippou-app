import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { SearchPage } from '../pages/SearchPage';

function ReSearch() {
  const navigate = useNavigate();
  return <button onClick={() => navigate('/search?q=' + encodeURIComponent('斎藤') + '&tab=opportunities')}>re</button>;
}

describe('W6j: 検索画面のまま再検索すると入力欄が新しい語になる', () => {
  it('q が変わると入力欄とタブが作り直される', () => {
    render(
      <MemoryRouter initialEntries={['/search?q=仁多見']}>
        <ReSearch />
        <Routes><Route path="/search" element={<SearchPage />} /></Routes>
      </MemoryRouter>,
    );
    const input = () => screen.getByPlaceholderText('キーワードで検索...') as HTMLInputElement;
    expect(input().value).toBe('仁多見');
    fireEvent.click(screen.getByText('re'));
    expect(input().value).toBe('斎藤');
    expect(screen.getByRole('tab', { name: '案件' }).getAttribute('aria-selected')).toBe('true');
  });
});
