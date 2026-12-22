// =====================================================
// TeamProgressTable — チーム別 目標進捗（手数料）一覧（全社タブ）
// 達成率順。行クリック/Enter でそのチームのチームタブへ（期間引き継ぎ）。
// =====================================================
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { Team } from '../../types';
import type { PeriodType } from '../../utils/salesPeriod';
import { getTeamCommissionInput, progressRate } from '../../features/dashboard/memberCommissionDummy';
import { TargetProgressCells } from './TargetProgressCells';
import { PROGRESS_HEADERS, teamPageUrl } from './progressHelpers';

export function TeamProgressTable({ teams, periodType, period }: { teams: Team[]; periodType: PeriodType; period: string }) {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const year = sp.get('year');
  const rows = teams
    .map(t => {
      const input = getTeamCommissionInput(t.id, periodType, period);
      return { team: t, input, rate: input ? progressRate(input) : -1 };
    })
    .sort((a, b) => b.rate - a.rate);
  if (rows.length === 0) return null;
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-1">🏢 チーム別 目標進捗</h3>
      <p className="text-xs text-gray-600 mb-3">手数料の目標進捗の達成率順。行を選ぶとそのチームのチームページへ移動します。</p>
      {/* 375px 等の狭幅では 目標・確定・合計 列を隠し、チーム名と目標進捗（率）を初期表示で見せる（sm 以上は従来どおり全列） */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-600 border-b border-gray-100">
              <th className="text-left py-1.5 pr-3">順位</th>
              <th className="text-left py-1.5 pr-3">チーム</th>
              {PROGRESS_HEADERS.map(h => (
                <th key={h} className={`text-right py-1.5 pr-3 whitespace-nowrap ${h === '目標進捗' ? '' : 'hidden sm:table-cell'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const url = teamPageUrl(row.team.id, periodType, period, year);
              return (
                <tr
                  key={row.team.id}
                  data-testid={`team-row-${row.team.id}`}
                  onClick={() => navigate(url)}
                  className="border-b border-gray-50 hover:bg-blue-50 cursor-pointer transition-colors"
                >
                  <td className="py-2 pr-3 text-gray-600 font-medium">#{i + 1}</td>
                  <td className="py-2 pr-3">
                    <Link
                      to={url}
                      onClick={e => e.stopPropagation()}
                      aria-label={`${row.team.name}のチームページを開く`}
                      className="rounded text-gray-800 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 hover:underline"
                    >
                      {row.team.name} <span aria-hidden className="text-gray-300">›</span>
                    </Link>
                  </td>
                  <TargetProgressCells input={row.input} narrowHide />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
