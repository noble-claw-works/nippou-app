// =====================================================
// RankSalesMatrix — ランク別売上のマトリックス表（行=契約・S〜D / 列=月・週・日）
// グラフ（RankSalesStackedBar）と同じ getRankPeriodSeries の数値を使う。
// =====================================================
import { CONTRACT, type RankSalesMonth } from './rankSalesDummy';
import { COL_UNIT, TOTAL_LABEL, MATRIX_ROWS, cellValue, manYen } from './rankMatrixData';
import type { RankPeriodSeries } from './rankPeriod';

interface Props { series: RankPeriodSeries; scope: string }

export function RankSalesMatrix({ series, scope }: Props) {
  const { rows, forecast, granularity: g } = series;
  const colTotal = (r: RankSalesMonth) => r.total;
  const rowTotal = (key: string) => rows.reduce((a, r) => a + cellValue(r, key), 0);
  const grand = rows.reduce((a, r) => a + colTotal(r), 0);
  const stickyHead = 'sticky left-0 z-10 bg-white text-left px-2 py-1 border-r border-gray-200 whitespace-nowrap';
  const num = 'px-2 py-1 text-right tabular-nums whitespace-nowrap';
  return (
    <div data-testid={`rank-sales-matrix-${scope}`}>
      <p className="text-[11px] text-gray-600 mb-1">単位: 万円（縦=契約・ランク / 横={COL_UNIT[g]}別）</p>
      <div className="w-full overflow-x-auto border border-gray-200 rounded-lg" data-testid="rank-sales-matrix-scroll">
        <table className="text-xs border-collapse min-w-full">
          <thead>
            <tr className="bg-gray-50 text-gray-700">
              <th className={stickyHead + ' bg-gray-50'} scope="col">ランク</th>
              {rows.map((r, i) => (
                <th key={r.month} scope="col" data-forecast={forecast[i] ? '1' : '0'}
                  className={`px-2 py-1 text-right font-medium whitespace-nowrap ${forecast[i] ? 'text-gray-600' : ''}`}>
                  {r.month}
                </th>
              ))}
              <th scope="col" className="px-2 py-1 text-right font-bold whitespace-nowrap border-l border-gray-200">合計</th>
            </tr>
          </thead>
          <tbody>
            {MATRIX_ROWS.map(rk => (
              <tr key={rk.key} data-testid={`matrix-row-${rk.key}`} className="border-t border-gray-100">
                <th scope="row" className={stickyHead + ' font-medium text-gray-800'}>
                  <span style={{ color: rk.color }}>■</span> {rk.key === CONTRACT.key ? CONTRACT.label : rk.label}
                </th>
                {rows.map((r, i) => (
                  <td key={r.month} data-forecast={forecast[i] ? '1' : '0'}
                    className={num + (forecast[i] ? ' bg-gray-50 text-gray-600' : ' text-gray-800')}>
                    {manYen(cellValue(r, rk.key))}
                  </td>
                ))}
                <td className={num + ' font-bold border-l border-gray-200'} data-testid={`matrix-rowtotal-${rk.key}`}>{manYen(rowTotal(rk.key))}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-300 bg-gray-50 font-bold" data-testid="matrix-total-row">
              <th scope="row" className={stickyHead + ' bg-gray-50'}>{TOTAL_LABEL[g]}</th>
              {rows.map((r, i) => (
                <td key={r.month} className={num + (forecast[i] ? ' text-gray-600' : '')}>{manYen(colTotal(r))}</td>
              ))}
              <td className={num + ' border-l border-gray-200'} data-testid="matrix-grand-total">{manYen(grand)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
