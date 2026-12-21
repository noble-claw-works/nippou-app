import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CommissionTargetCard } from '../features/dashboard/CommissionTargetCard';
import { calcCommissionSummary, COMMISSION_DUMMY } from '../features/dashboard/commissionDummy';

describe('calcCommissionSummary', () => {
  it('主上の表を再現する', () => {
    const s = calcCommissionSummary({ target: 17_835_000, confirmed: 18_474_453, total: 18_770_889 });
    expect(s.achievementRate.toFixed(2)).toBe('105.25');
    expect(s.diff).toBe(935_889);
    expect(s.forecast).toBe(296_436);
    expect(s.achieved).toBe(true);
  });
  it('scope別の達成/未達', () => {
    const r = (k: 'personal' | 'team' | 'company') => calcCommissionSummary(COMMISSION_DUMMY[k]).achievementRate;
    expect(r('personal')).toBeGreaterThan(105);
    expect(r('team')).toBeGreaterThanOrEqual(90);
    expect(r('team')).toBeLessThan(100);
    expect(Math.round(r('company'))).toBe(106);
  });
  it('目標0でも落ちない', () => {
    expect(calcCommissionSummary({ target: 0, confirmed: 0, total: 0 }).achievementRate).toBe(0);
  });
});

describe('CommissionTargetCard', () => {
  it('個人: 超過表示', () => {
    render(<CommissionTargetCard scope="personal" />);
    expect(screen.getByText('手数料 目標進捗（個人）')).toBeTruthy();
    expect(screen.getByTestId('commission-rate').textContent).toBe('114.15%');
    expect(screen.getByTestId('commission-remain').textContent).toBe('目標超過 +¥2,523,951');
    expect(screen.getByTestId('commission-badge').textContent).toContain('目標達成');
    expect(screen.getByText('¥296,436')).toBeTruthy();
    expect(screen.getByText('¥20,062,515')).toBeTruthy();
  });
  it('チーム: 未達表示', () => {
    render(<CommissionTargetCard scope="team" />);
    expect(screen.getByText('手数料 目標進捗（チーム）')).toBeTruthy();
    expect(screen.getByTestId('commission-remain').textContent).toBe('目標まで残り ¥2,037,000');
    expect(screen.getByTestId('commission-badge').textContent).toContain('未達');
  });
  it('全社: 超過表示（12月の確定を加えて目標超え）', () => {
    render(<CommissionTargetCard scope="company" />);
    expect(screen.getByText('手数料 目標進捗（全社）')).toBeTruthy();
    expect(screen.getByTestId('commission-remain').textContent).toBe('目標超過 +¥22,465,000');
  });
});
