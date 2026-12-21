import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { getRankPeriodSeries } from '../features/dashboard/rankPeriod';
import { manYen } from '../features/dashboard/rankMatrixData';

class RO { observe() {} unobserve() {} disconnect() {} }
beforeEach(() => { (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO; });

const open = (props: Parameters<typeof RankSalesStackedBar>[0]) => {
  render(<RankSalesStackedBar {...props} />);
  fireEvent.click(screen.getByRole('button', { name: '表（マトリックス）' }));
};
const headCols = () => within(screen.getByTestId('rank-sales-matrix-team')).getAllByRole('columnheader').length - 2; // 行見出し列と合計列を除く

describe('RankSalesMatrix', () => {
  it('既定はグラフ、切替で表↔グラフ', () => {
    render(<RankSalesStackedBar scope="team" />);
    expect(screen.getByRole('img', { name: 'ランク別 月次売上（チーム）' })).toBeInTheDocument();
    expect(screen.queryByTestId('rank-sales-matrix-team')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '表（マトリックス）' }));
    expect(screen.getByTestId('rank-sales-matrix-team')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'グラフ' }));
    expect(screen.getByRole('img')).toBeInTheDocument();
  });
  it('行は契約・S・A・B・C・D の6つ、Dは0', () => {
    open({ scope: 'team' });
    for (const k of ['contract', 'S', 'A', 'B', 'C', 'D']) expect(screen.getByTestId(`matrix-row-${k}`)).toBeInTheDocument();
    expect(screen.getByTestId('matrix-rowtotal-D')).toHaveTextContent('0');
    expect(screen.getByText(/契約/, { selector: 'th' })).toBeInTheDocument();
  });
  it('列数: 年=12 / 四半期=週数 / 月=日数', () => {
    for (const [t, p] of [['annual', '2026'], ['quarterly', '2026-Q3'], ['monthly', '2026-12']] as const) {
      const { unmount } = render(<RankSalesStackedBar scope="team" periodType={t} period={p} />);
      fireEvent.click(screen.getByRole('button', { name: '表（マトリックス）' }));
      expect(headCols()).toBe(getRankPeriodSeries('team', t, p).rows.length);
      unmount();
    }
    expect(getRankPeriodSeries('team', 'annual', '2026').rows).toHaveLength(12);
    expect(getRankPeriodSeries('team', 'monthly', '2026-12').rows).toHaveLength(31);
  });
  it('合計がグラフ系列と一致', () => {
    open({ scope: 'team', periodType: 'monthly', period: '2026-12' });
    const rows = getRankPeriodSeries('team', 'monthly', '2026-12').rows;
    expect(screen.getByTestId('matrix-grand-total')).toHaveTextContent(manYen(rows.reduce((a, r) => a + r.total, 0)));
    expect(screen.getByTestId('matrix-rowtotal-S')).toHaveTextContent(manYen(rows.reduce((a, r) => a + r.S, 0)));
  });
  it('見込み列は淡色フラグ', () => {
    open({ scope: 'team' });
    expect(screen.getAllByRole('columnheader').some(h => h.getAttribute('data-forecast') === '1')).toBe(true);
  });
});
