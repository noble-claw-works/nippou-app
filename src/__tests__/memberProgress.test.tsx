// 目標進捗（メンバー別・チーム別）: 合計の整合・期間連動・行クリック遷移・キーボード操作
import { describe, it, expect } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import type { Team, User } from '../types';
import { COMMISSION_DUMMY } from '../features/dashboard/commissionDummy';
import {
  MEMBER_DUMMY, TEAM_DUMMY, TEAM_DUMMY_ORDER, memberIdsOfTeam,
  getMemberCommissionInput, getTeamCommissionInput,
} from '../features/dashboard/memberCommissionDummy';
import { MemberRankingTable } from '../components/sales/MemberRankingTable';
import { TeamProgressTable } from '../components/sales/TeamProgressTable';

const add = (list: { target: number; confirmed: number; total: number }[]) =>
  list.reduce((a, b) => ({ target: a.target + b.target, confirmed: a.confirmed + b.confirmed, total: a.total + b.total }), { target: 0, confirmed: 0, total: 0 });

describe('ダミーデータの整合', () => {
  it('メンバー合計 = チーム値', () => {
    for (const t of TEAM_DUMMY_ORDER) {
      expect(add(memberIdsOfTeam(t).map(id => MEMBER_DUMMY[id].input))).toEqual(TEAM_DUMMY[t]);
    }
  });
  it('チーム合計 = 全社値、t1 = team、u1 = personal', () => {
    expect(add(TEAM_DUMMY_ORDER.map(t => TEAM_DUMMY[t]))).toEqual(COMMISSION_DUMMY.company);
    expect(TEAM_DUMMY.t1).toEqual(COMMISSION_DUMMY.team);
    expect(MEMBER_DUMMY.u1.input).toEqual(COMMISSION_DUMMY.personal);
  });
  it('四半期・月次でも 月次/四半期の合計がメンバー→チームで一致し、期間で値が変わる', () => {
    for (const [pt, p] of [['quarterly', '2026-Q3'], ['monthly', '2026-08']] as const) {
      for (const t of TEAM_DUMMY_ORDER) {
        const s = add(memberIdsOfTeam(t).map(id => getMemberCommissionInput(id, pt, p)!));
        const team = getTeamCommissionInput(t, pt, p)!;
        // 目標は 年÷12 / 年÷4 を各自丸めるため ±3円の端数差を許容。確定・合計は完全一致
        expect(Math.abs(s.target - team.target)).toBeLessThanOrEqual(3);
        expect({ c: s.confirmed, t: s.total }).toEqual({ c: team.confirmed, t: team.total });
      }
      const all = add(TEAM_DUMMY_ORDER.map(t => getTeamCommissionInput(t, pt, p)!));
      expect(all.confirmed).toBe(getTeamCommissionInput('t1', pt, p)!.confirmed + getTeamCommissionInput('t2', pt, p)!.confirmed + getTeamCommissionInput('t3', pt, p)!.confirmed);
    }
    const a = getMemberCommissionInput('u3', 'annual', '2026')!;
    const q = getMemberCommissionInput('u3', 'quarterly', '2026-Q3')!;
    const m = getMemberCommissionInput('u3', 'monthly', '2026-08')!;
    expect(q.target).toBe(Math.round(a.target / 4));
    expect(m.target).toBe(Math.round(a.target / 12));
    expect(q.confirmed).not.toBe(a.confirmed);
    expect(m.confirmed).not.toBe(q.confirmed);
  });
});

const mkUser = (id: string, name: string): User => ({ id, name, email: id + '@x.jp', role: 'general', teamIds: ['t1'], status: 'active', lastLogin: '', avatarInitials: name[0] } as User);
const members = [mkUser('u1', '霧島 遥'), mkUser('u3', '山田 太郎'), mkUser('u4', '佐藤 花子')];
const teams = ['t1', 't2', 't3'].map(id => ({ id, name: 'チーム' + id, description: '', managerIds: [], memberIds: [] }) as Team);

function Loc() { const l = useLocation(); return <div data-testid="loc">{l.pathname + l.search}</div>; }
const wrap = (ui: React.ReactNode, url = '/dashboard?tab=team&pt=quarterly&period=2026-Q3&year=2026') => render(
  <MemoryRouter initialEntries={[url]}><Routes><Route path="*" element={<>{ui}<Loc /></>} /></Routes></MemoryRouter>,
);

describe('MemberRankingTable', () => {
  it('達成率順に並び、行クリックで個人ページ URL（期間引き継ぎ）へ遷移する', () => {
    wrap(<MemberRankingTable members={members} policies={[]} salesTargets={[]} periodType="quarterly" period="2026-Q3" />);
    const rows = screen.getAllByTestId(/member-row-/);
    expect(rows[0].getAttribute('data-testid')).toBe('member-row-u1'); // 114%
    expect(within(rows[2]).getByText('山田 太郎')).toBeTruthy();
    fireEvent.click(rows[1]);
    const loc = new URLSearchParams(screen.getByTestId('loc').textContent!.split('?')[1]);
    expect(loc.get('tab')).toBe('personal');
    expect(loc.get('user')).toBe('u4');
    expect(loc.get('pt')).toBe('quarterly');
    expect(loc.get('period')).toBe('2026-Q3');
    expect(loc.get('year')).toBe('2026');
  });
  it('年間: 超過・あと少し・遅れの状態が付く', () => {
    wrap(<MemberRankingTable members={members} policies={[]} salesTargets={[]} periodType="annual" period="2026" />);
    expect(within(screen.getByTestId('member-row-u1')).getByText('超過')).toBeTruthy();
    expect(within(screen.getByTestId('member-row-u4')).getByText('あと少し')).toBeTruthy();
    expect(within(screen.getByTestId('member-row-u3')).getByText('遅れ')).toBeTruthy();
    expect(within(screen.getByTestId('member-row-u1')).getByText('+¥2,523,951 超過')).toBeTruthy();
  });
  it('キーボード（Tab → Enter）で遷移できる', () => {
    wrap(<MemberRankingTable members={members} policies={[]} salesTargets={[]} periodType="annual" period="2026" />);
    // 行内のリンク（<a href>）がフォーカス可能で、Enter = click で遷移する（フォーカスリング付き）
    const link = screen.getByRole('link', { name: /霧島 遥さんの個人ページ/ });
    expect(link.getAttribute('href')).toContain('user=u1');
    expect(link.className).toContain('focus-visible:ring-2');
    link.focus();
    expect(document.activeElement).toBe(link);
    fireEvent.click(link);
    expect(screen.getByTestId('loc').textContent).toContain('user=u1');
  });
  it('期間切替で表示値が変わる', () => {
    const { unmount } = wrap(<MemberRankingTable members={members} policies={[]} salesTargets={[]} periodType="annual" period="2026" />);
    const annual = screen.getByTestId('member-row-u3').textContent;
    unmount();
    wrap(<MemberRankingTable members={members} policies={[]} salesTargets={[]} periodType="monthly" period="2026-08" />);
    expect(screen.getByTestId('member-row-u3').textContent).not.toBe(annual);
  });
});

describe('TeamProgressTable', () => {
  it('チーム行クリックでチームタブ URL（期間引き継ぎ）へ遷移、Enter でも可', () => {
    wrap(<TeamProgressTable teams={teams} periodType="quarterly" period="2026-Q3" />);
    expect(screen.getAllByTestId(/team-row-/)[0].getAttribute('data-testid')).toBe('team-row-t2'); // 114.96%
    fireEvent.click(screen.getByTestId('team-row-t1'));
    let loc = new URLSearchParams(screen.getByTestId('loc').textContent!.split('?')[1]);
    expect([loc.get('tab'), loc.get('team'), loc.get('pt'), loc.get('period')]).toEqual(['team', 't1', 'quarterly', '2026-Q3']);
    const link = screen.getByRole('link', { name: /チームt2のチームページ/ });
    link.focus();
    expect(document.activeElement).toBe(link);
    fireEvent.click(link);
    loc = new URLSearchParams(screen.getByTestId('loc').textContent!.split('?')[1]);
    expect(loc.get('team')).toBe('t2');
  });
});
