// 案B: ダッシュボードの役割切替・チーム遷移・狭幅表・Esc 閉じ・文字色
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { useAppStore } from '../store';
import { DashboardPage } from '../pages/DashboardPage';
import { NotificationBell } from '../components/notifications/NotificationBell';
import { AppShell } from '../components/layout/AppShell';
import { TeamProgressTable } from '../components/sales/TeamProgressTable';

function renderDash(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/dashboard" element={<DashboardPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('S2: 役割切替後の個人ダッシュボードの対象者一致', () => {
  beforeEach(() => { useAppStore.setState({ currentRole: 'admin', currentUserId: 'u6' }); });
  it('管理者（高田）本人: 見出し・select が本人で、他人の数字を出さない', () => {
    renderDash('/dashboard?tab=personal');
    expect(screen.getByTestId('personal-subject').textContent).toContain('高田 一郎さん（本人）');
    const sel = screen.getByLabelText('対象者') as HTMLSelectElement;
    expect(sel.value).toBe('u6');
    expect(within(sel).getByRole('option', { name: '高田 一郎' })).toBeTruthy();
    expect(screen.getByTestId('personal-no-commission')).toBeTruthy();
  });
  it('select で他者を選ぶと見出しも他者名になる', () => {
    renderDash('/dashboard?tab=personal');
    fireEvent.change(screen.getByLabelText('対象者'), { target: { value: 'u1' } });
    expect(screen.getByTestId('personal-subject').textContent).toContain('霧島 遥さん');
    expect(screen.getByTestId('personal-subject').textContent).not.toContain('本人');
    expect(screen.queryByTestId('personal-no-commission')).toBeNull();
  });
});

describe('S2: 上長で URL の team が常に優先される', () => {
  beforeEach(() => { useAppStore.setState({ currentRole: 'manager', currentUserId: 'u4' }); });
  it.each([['t2', '営業2課'], ['t3', '営業3課'], ['t1', '営業1課']])('team=%s → %s', (id, name) => {
    renderDash(`/dashboard?tab=team&team=${id}`);
    expect(screen.getByTestId('team-subject').textContent).toBe(name);
  });
  it('全社タブの行クリックで t2 のチームタブが開く', () => {
    renderDash('/dashboard?tab=company');
    fireEvent.click(screen.getByTestId('team-row-t2'));
    expect(screen.getByTestId('team-subject').textContent).toBe('営業2課');
  });
  it('team 無指定は自チーム', () => {
    renderDash('/dashboard?tab=team');
    expect(screen.getByTestId('team-subject').textContent).toBe('営業1課');
  });
});

describe('S3/色: チーム別 目標進捗表', () => {
  it('狭幅では目標・確定・合計を隠し、目標進捗は常時表示。文字色は gray-600', () => {
    const teams = useAppStore.getState().teams;
    const { container } = render(<MemoryRouter><TeamProgressTable teams={teams} periodType="annual" period="2026" /></MemoryRouter>);
    const ths = Array.from(container.querySelectorAll('th'));
    const byText = (t: string) => ths.find(th => th.textContent === t)!;
    expect(byText('目標進捗').className).not.toContain('hidden');
    for (const t of ['目標', '確定', '合計(見込有)']) expect(byText(t).className).toContain('hidden sm:table-cell');
    expect(container.querySelector('thead tr')!.className).toContain('text-gray-600');
    expect(container.querySelector('thead tr')!.className).not.toContain('text-gray-400');
    expect(container.querySelector('p')!.className).toContain('text-gray-600');
    expect(screen.getAllByTestId('progress-rate').length).toBeGreaterThan(0);
  });
});

describe('S3: Esc でポップオーバーを閉じフォーカスを戻す', () => {
  it('通知ベル', () => {
    render(<MemoryRouter><NotificationBell /></MemoryRouter>);
    const btn = screen.getByRole('button', { name: '通知' });
    fireEvent.click(btn);
    expect(screen.getByText(/すべての通知を見る/)).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText(/すべての通知を見る/)).toBeNull();
    expect(document.activeElement).toBe(btn);
  });
  it('役割切替メニュー', () => {
    useAppStore.setState({ currentRole: 'general', currentUserId: 'u1' });
    render(<MemoryRouter><AppShell><div /></AppShell></MemoryRouter>);
    const btn = screen.getByRole('button', { name: /一般/ });
    fireEvent.click(btn);
    expect(screen.getByText('ログアウト')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('ログアウト')).toBeNull();
    expect(document.activeElement).toBe(btn);
  });
});
