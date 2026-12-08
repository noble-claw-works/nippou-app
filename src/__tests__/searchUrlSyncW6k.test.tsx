import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { SearchPage } from '../pages/SearchPage';

function Loc() {
  const l = useLocation();
  return <div data-testid="loc">{decodeURIComponent(l.search)}</div>;
}

const setup = (url: string) => render(
  <MemoryRouter initialEntries={[url]}>
    <Loc />
    <Routes><Route path="/search" element={<SearchPage />} /></Routes>
  </MemoryRouter>,
);
const input = () => screen.getByPlaceholderText('キーワードで検索...') as HTMLInputElement;
const loc = () => screen.getByTestId('loc').textContent ?? '';

describe('W6k: 検索画面の語・タブを URL に書き戻す（r11q F-1/F-2）', () => {
  it('ページ内の欄で Enter すると URL の q が入力語になる', () => {
    setup('/search?q=斎藤');
    fireEvent.change(input(), { target: { value: '仁多見' } });
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(loc()).toContain('q=仁多見');
    expect(input().value).toBe('仁多見');
  });

  it('検索ボタンでも URL の q が入力語になる', () => {
    setup('/search?q=斎藤&tab=opportunities');
    fireEvent.change(input(), { target: { value: 'GILSON' } });
    fireEvent.click(screen.getByRole('button', { name: '検索' }));
    expect(loc()).toContain('q=GILSON');
    expect(loc()).toContain('tab=opportunities');
  });

  it('タブを切り替えると URL の tab が変わる（日報は tab なし）', () => {
    setup('/search?q=GILSON&tab=opportunities');
    fireEvent.click(screen.getByRole('tab', { name: '顧客（世帯）' }));
    expect(loc()).toContain('tab=customers');
    expect(screen.getByRole('tab', { name: '顧客（世帯）' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: '日報' }));
    expect(loc()).not.toContain('tab=');
    expect(input().value).toBe('GILSON');
  });
});
